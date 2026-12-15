package com.mauriciojf.deliveryHub;

import com.mauriciojf.deliveryHub.enums.DeliveryStatus;
import static com.mauriciojf.deliveryHub.enums.DeliveryStatus.*;
import java.util.*;
import java.time.Instant;
import java.nio.file.*;
import java.security.*;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.*;

final class Dispatch {
    static final JsonMapper JSON = JsonMapper.builder().build();
    static final String TABLE = System.getenv("DELIVERY_TABLE");
    private static final Path FILE = Path.of(".deliveryhub.json");
    private static final SecureRandom RANDOM = new SecureRandom();
    private static class Cloud { static final DynamoDbClient DB = DynamoDbClient.create(); }
    record Account(String company, String name, boolean manager, String salt, String hash) {}
    record Session(String username, long until) {}
    record Point(double lat, double lng) {}
    record Event(int id, String actor, String action, String reason, String at, int active) {}
    static class Job {
        public int id;
        public String company, description, phone, instructions, driver="", driverName="", createdAt;
        public Point pickup, destination;
        public DeliveryStatus status=AVAILABLE;
    }
    static class State {
        public long revision;
        public Map<String,Account> users = new HashMap<>();
        public Map<String,Session> sessions = new LinkedHashMap<>();
        public List<Job> orders = new ArrayList<>();
        public Map<String,List<Event>> history = new HashMap<>();
    }
    static String random() {
        byte[] bytes=new byte[24]; RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }
    static String hash(String password, String salt) throws Exception {
        var spec=new PBEKeySpec(password.toCharArray(), HexFormat.of().parseHex(salt),600000,256);
        return HexFormat.of().formatHex(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded());
    }
    static Account account(String company,String name,boolean manager,String password) throws Exception {
        String salt=random();
        return new Account(company,name,manager,salt,hash(password,salt));
    }
    static State seed() throws Exception {
        State s=new State();
        String a="Distrito Sur", b="Mensajería Norte";
        s.users.put("sofia",account(a,"Sofía López",true,"demo-sur"));
        s.users.put("lucas",account(a,"Lucas Ruiz",false,"demo-sur"));
        s.users.put("ana",account(a,"Ana Díaz",false,"demo-sur"));
        s.users.put("norte",account(b,"Martín Paz",true,"demo-norte"));
        for(String company:List.of(a,b)){
            s.history.put(company,new ArrayList<>());
            for(int i=0;i<2;i++){
                Job j=new Job(); j.company=company; j.id=s.orders.size()+1;
                j.description=(company.equals(a)?List.of("Dos pizzas grandes","Caja de medialunas"):List.of("Carpeta firmada","Paquete frágil")).get(i);
                j.phone=""; j.instructions=i==0?"Tocar el timbre de planta baja":"Entregar en recepción";
                j.pickup=new Point(-34.6037,-58.3816);
                j.destination=i==0?new Point(-34.5964,-58.393):new Point(-34.6115,-58.372);
                j.createdAt=Instant.now().toString();s.orders.add(j);
                s.history.get(company).add(new Event(j.id,"Demo","CREATED","",j.createdAt,0));
            }
        }
        return s;
    }
    static Map<String,AttributeValue> key(){return Map.of("pk",AttributeValue.fromS("dispatch"));}

    static State read() throws Exception {
        if(TABLE==null) return Files.exists(FILE)?JSON.readValue(Files.readString(FILE),State.class):seed();
        var item=Cloud.DB.getItem(r->r.tableName(TABLE).key(key()).consistentRead(true)).item();
        return item.isEmpty()?seed():JSON.readValue(item.get("data").s(),State.class);
    }
    static void save(State s) throws Exception {
        long old=s.revision++;
        String data=JSON.writeValueAsString(s);
        check(data.getBytes(StandardCharsets.UTF_8).length<380000,"Demo llena. Contactá al administrador.");
        if(TABLE==null){
            Path temp=Path.of(".deliveryhub.tmp");
            Files.writeString(temp,data);
            Files.move(temp,FILE,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);
        } else {
            var item=new HashMap<>(key());
            item.put("data",AttributeValue.fromS(data));
            item.put("rev",AttributeValue.fromN(Long.toString(s.revision)));
            Cloud.DB.putItem(p->p.tableName(TABLE).item(item)
                .conditionExpression("attribute_not_exists(pk) OR rev = :v")
                .expressionAttributeValues(Map.of(":v",AttributeValue.fromN(Long.toString(old)))));
        }
    }
    static void check(boolean ok,String msg){if(!ok)throw new IllegalArgumentException(msg);}
    static String field(JsonNode in,String key,int max){
        String str=in.path(key).asString("").strip();
        check(str.length()<=max,"Campo demasiado largo: "+key);
        return str;
    }
    static Point point(JsonNode input){
        var lat=input.path("lat");var lng=input.path("lng");
        check(lat.isNumber() && lng.isNumber() && Math.abs(lat.asDouble())<=90 && Math.abs(lng.asDouble())<=180,"Ubicación inválida");
        return new Point(lat.asDouble(),lng.asDouble());
    }
    static synchronized String handle(String body,String token) {
        try{
            check(body!=null && body.length()<=8192,"Solicitud inválida");
            JsonNode in=JSON.readTree(body);
            for(int i=0;i<4;i++){
                try{return JSON.writeValueAsString(process(read(),in,token));}
                catch(ConditionalCheckFailedException collision){ /* reread and validate against the winning write */ }
            }
            return JSON.writeValueAsString(Map.of("error","Otro usuario actualizó los pedidos. Reintentá."));
        }catch(IllegalArgumentException e){return JSON.writeValueAsString(Map.of("error",e.getMessage()));}
        catch(Exception e){return JSON.writeValueAsString(Map.of("error","No se pudo procesar la solicitud. Reintentá."));}
    }
    static Map<String,Object> process(State s,JsonNode in,String token) throws Exception {
        String action=field(in,"action",25);
        long now=Instant.now().getEpochSecond();
        s.sessions.values().removeIf(t->t.until<=now);
        boolean login=action.equals("login");
        if(login){
            String username=field(in,"username",32).toLowerCase(Locale.ROOT);
            var account=s.users.get(username);
            check(account!=null && MessageDigest.isEqual(account.hash.getBytes(StandardCharsets.UTF_8),
                hash(field(in,"password",100),account.salt).getBytes(StandardCharsets.UTF_8)),"Usuario o contraseña incorrectos");
            token=random();
            if(s.sessions.size()>=100)s.sessions.remove(s.sessions.keySet().iterator().next());
            s.sessions.put(token,new Session(username,now+14400));
        }
        Session session=s.sessions.get(token);
        if(session==null)return Map.of("error","Iniciá sesión nuevamente","expired",true);
        if(action.equals("logout")){s.sessions.remove(token);save(s);return Map.of("ok",true);}
        var user=s.users.get(session.username);
        String company=user.company;
        boolean manager=user.manager;
        if(action.equals("register")){
            check(manager,"Acceso denegado");
            String username=field(in,"username",32).toLowerCase(Locale.ROOT), name=field(in,"name",60),password=field(in,"password",100);
            check(username.matches("[a-z0-9_.-]{3,32}") && !name.isEmpty() && password.length()>=8,"Revisá los datos del repartidor");
            check(!s.users.containsKey(username),"Usuario ocupado");
            check(s.users.size()<50,"Límite de cuentas de demostración");
            s.users.put(username,account(company,name,false,password));
        }else if(!login && !action.equals("list")){
            Job j;
            String reason=field(in,"reason",180);
            if(action.equals("create")){
                check(manager,"Acceso denegado");
                check(s.orders.size()<140,"Límite de pedidos de demostración");
                j=new Job();j.company=company;j.id=s.orders.size()+1;
                j.description=field(in,"description",140);check(!j.description.isBlank(),"Falta la descripción");
                j.phone=field(in,"phone",24);j.instructions=field(in,"instructions",260);
                j.pickup=point(in.path("pickup"));j.destination=point(in.path("destination"));
                j.createdAt=Instant.now().toString();s.orders.add(j);
            }else{
                int id=in.path("id").asInt(0);
                check(id>0 && id<=s.orders.size() && s.orders.get(id-1).company.equals(company),"Pedido no disponible");
                j=s.orders.get(id-1);
                boolean mine=!manager && session.username.equals(j.driver);
                String conflict="El pedido ya cambió o no tenés permiso";
                switch(action){
                    case "accept" -> {check(!manager && j.status==AVAILABLE,conflict);j.driver=session.username;j.driverName=user.name;j.status=ACCEPTED;}
                    case "release" -> {check(mine && j.status==ACCEPTED,conflict);j.driver="";j.driverName="";j.status=AVAILABLE;}
                    case "pickup" -> {check(mine && j.status==ACCEPTED,conflict);j.status=PICKED_UP;}
                    case "deliver" -> {check(mine && j.status==PICKED_UP,conflict);j.status=DELIVERED;}
                    case "interrupt" -> {check(mine && j.status==PICKED_UP && !reason.isEmpty(),conflict);j.status=INTERRUPTED;}
                    case "return" -> {check(manager && j.status==INTERRUPTED,conflict);j.status=AVAILABLE;j.driver="";j.driverName="";}
                    case "cancel" -> {check(manager && (j.status==AVAILABLE||j.status==ACCEPTED),conflict);j.status=CANCELLED;}
                    default -> throw new IllegalArgumentException("Acción inválida");
                }
            }
            int count=(int)s.orders.stream().filter(o->session.username.equals(o.driver) && Set.of(ACCEPTED,PICKED_UP,INTERRUPTED).contains(o.status)).count();
            s.history.get(company).add(new Event(j.id,user.name+" (@"+session.username+")",action,reason,Instant.now().toString(),count));
        }
        if(!action.equals("list"))save(s);
        var out=new HashMap<String,Object>();
        if(login)out.put("token",token);
        out.put("name",user.name);out.put("username",session.username);out.put("manager",manager);
        out.put("company",company);out.put("mode",TABLE==null?"Java local":"AWS · Lambda + DynamoDB");
        out.put("orders",s.orders.stream().filter(j->company.equals(j.company) && (manager || j.status==AVAILABLE || j.driver.equals(session.username))).toList());
        out.put("history",manager?s.history.get(company):List.of());
        return out;
    }
}
