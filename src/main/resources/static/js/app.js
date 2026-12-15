import {LeafletMap, TileLayer, Marker, DivIcon} from '../vendor/leaflet.js';

const $ = id => document.getElementById(id);
const center = {lat:-32.8895, lng:-68.8458};
const map = new LeafletMap('map').setView(center,14);
new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

const statusText = {AVAILABLE:'Disponible', ACCEPTED:'Aceptado', PICKED_UP:'En camino',
    INTERRUPTED:'Interrumpido', DELIVERED:'Entregado', CANCELLED:'Cancelado'};
const actionText = {CREATED:'Creación',create:'Creación',accept:'Aceptación',pickup:'Retiro',release:'Liberación',
    deliver:'Entrega',interrupt:'Interrupción',return:'Devolución confirmada',cancel:'Cancelación'};
const sandbox = new URLSearchParams(location.search).has('demo');
const sessionKey = sandbox?'simulation':'dispatch';
let token = sessionStorage.getItem(sessionKey)||'';
let user=null, filter='open', pending=false, toastTimer, selected=null;
let points, placing, snapshot;
const markers=[];
let positionMarker=null, locationRequest=0;
function locate(){
    const button=$('locate');
    if(!window.isSecureContext || !navigator.geolocation){
        notice('Ubicación no disponible. Usá HTTPS o elegí el punto en el mapa.');
        return;
    }
    const requestId=++locationRequest;
    const editorWasOpen=!$('editor').hidden;
    const previousSelection=selected;
    const previousView=map.getCenter();
    button.disabled=true;
    button.textContent='Buscando…';
    function finish(){
        if(requestId!==locationRequest)return false;
        button.disabled=false;
        button.textContent='◎ Mi ubicación';
        return true;
    }
    function unavailable(error){
        if(!finish())return;
        notice(error.code===1?'Permiso denegado. Podés elegir el punto en el mapa.':
            'No pudimos obtener tu ubicación. Reintentá o elegí el punto en el mapa.');
    }
    navigator.geolocation.getCurrentPosition(({coords})=>{
        if(!finish())return;
        const here={lat:coords.latitude,lng:coords.longitude};
        if(positionMarker)positionMarker.setLatLng(here);
        else{
            const icon=new DivIcon({className:'my-position',html:'',iconSize:[18,18],iconAnchor:[9,9]});
            positionMarker=new Marker(here,{icon,interactive:false,keyboard:false,title:'Mi ubicación'}).addTo(map);
        }
        // A late GPS fix must not disrupt a destination or a map the user moved.
        if(editorWasOpen===$('editor').hidden || selected!==previousSelection || !map.getCenter().equals(previousView))return;
        map.setView(here,15);
        if(matchMedia('(max-width:800px)').matches)window.scrollTo({top:0,behavior:'smooth'});
        notice('Tu ubicación · Precisión aproximada de '+Math.round(coords.accuracy)+' m');
    },unavailable,{enableHighAccuracy:true,timeout:10000,maximumAge:15000});
}
$('locate').onclick=locate;
function notice(message){
    clearTimeout(toastTimer);
    $('toast').textContent=message;
    $('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,3500);
}
function element(tag,text,cls=''){
    const node=document.createElement(tag);
    node.textContent=text;
    node.className=cls;
    return node;
}
function button(label,handler,cls='secondary'){
    const node=element('button',label,cls);
    node.type='button'; node.addEventListener('click',handler);
    return node;
}
function clearMap(){
    for(const marker of markers.splice(0))marker.remove();
    $('mapNote').hidden=true;
}
function pin(point,label,kind,handler){
    const icon=new DivIcon({className:'pin '+kind,html:'<span>'+label+'</span>',iconSize:[34,34],iconAnchor:[17,34]});
    const marker=new Marker(point,{icon,title:kind==='pickup'?'Retiro':'Destino '+label}).addTo(map);
    if(handler)marker.on('click',handler);
    markers.push(marker);
}
function note(text){
    $('mapNote').textContent=text;
    $('mapNote').hidden=false;
}
function fit(coords){
    if(coords.length>1)map.fitBounds(coords,{padding:[60,65],maxZoom:16});
    else map.setView(coords[0]||center,15);
}
function showOrder(order,scroll=true){
    clearMap();selected=order.id;
    pin(order.pickup,'A','pickup');pin(order.destination,'B','destination');
    fit([order.pickup,order.destination]);
    note('Pedido #'+order.id+' · '+statusText[order.status]);
    if(scroll && matchMedia('(max-width:800px)').matches)window.scrollTo({top:0,behavior:'smooth'});
}
function overview(jobs,refit){
    clearMap();selected=null;
    const active=jobs.filter(j=>!closed(j));
    active.forEach(j=>pin(j.destination,j.id,'destination',()=>showOrder(j,false)));
    if(refit){
        const nearby=active.map(j=>j.destination).filter(p=>Math.abs(p.lat-center.lat)<0.3 && Math.abs(p.lng-center.lng)<0.3);
        fit(nearby);
    }
}
function selectPoint(key){
    placing=key;
    for(const k of ['pickup','destination']){
        const p=points[k];
        $(k).textContent=(k==='pickup'?'A · Retiro':'B · Destino')+'   '+(p?p.lat.toFixed(5)+', '+p.lng.toFixed(5):'Elegir en el mapa');
        $(k).classList.toggle('active',k===key);
    }
    note('Tocá el mapa para marcar '+(key==='pickup'?'el retiro':'el destino'));
}
map.on('click',e=>{
    if($('editor').hidden)return;
    points[placing]={lat:e.latlng.lat,lng:e.latlng.lng};
    clearMap();
    if(points.pickup)pin(points.pickup,'A','pickup');
    if(points.destination)pin(points.destination,'B','destination');
    selectPoint('destination');
    if(points.destination)note('Retiro y destino seleccionados');
});
function edit(enabled){
    $('workspace').hidden=enabled;
    $('editor').hidden=!enabled;
    clearMap();selected=null;
    if(enabled){
        $('orderForm').reset();
        points={pickup:{...center},destination:null};
        pin(center,'A','pickup');map.setView(center,14);
        selectPoint('destination');
    }else if(user)render(true);
    window.scrollTo(0,0);$('workspace').parentElement.scrollTop=0;
}
$('newOrder').onclick=()=>edit(true);
$('closeEditor').onclick=()=>edit(false);
$('pickup').onclick=()=>selectPoint('pickup');
$('destination').onclick=()=>selectPoint('destination');
$('newDriver').onclick=()=>{
    $('driverError').textContent='';$('driverForm').reset();$('driverDialog').showModal();
};
$('closeDriver').onclick=()=>$('driverDialog').close();

async function request(action,fields){
    const data={...fields,action};
    if(sandbox)return (await import('./sandbox.js')).simulate(data,token);
    const res=await fetch('api',{method:'POST',headers:{'Content-Type':'application/json','x-session':token},body:JSON.stringify(data)});
    if(!res.ok)throw Error('API no disponible. Iniciá el servidor Java o abrí ?demo para simular.');
    return res.json();
}
function reset(){
    locationRequest++;
    positionMarker?.remove();positionMarker=null;
    $('locate').hidden=true;$('locate').disabled=false;$('locate').textContent='◎ Mi ubicación';
    snapshot=null;token='';user=null;selected=null;sessionStorage.removeItem(sessionKey);
    $('driverDialog').close();$('workspace').hidden=true;$('editor').hidden=true;
    $('welcome').hidden=false;$('company').textContent='';$('logout').hidden=true;
    $('ordersList').replaceChildren();$('login').reset();$('orderForm').reset();$('driverForm').reset();
    $('mode').textContent=sandbox?'Simulación local':'Demo · Solo datos ficticios';
    clearMap();map.setView(center,14);
}
async function run(action,fields={},quiet=false){
    if(pending)return;
    pending=true;
    const previous=token;
    try{
        const result=await request(action,fields);
        if(result.expired)reset();
        if(result.error)throw Error(result.error);
        if(action==='logout'){reset();return}
        if(result.token){
            token=result.token;sessionStorage.setItem(sessionKey,token);filter='open';
        }
        const first=!user;
        user=result;
        $('company').textContent=user.company;
        $('name').textContent=user.name;
        $('role').textContent=(user.manager?'Administración':'Reparto')+' · '+user.company;
        $('mode').textContent=user.mode;
        $('toolbar').hidden=!user.manager;$('newDriver').hidden=sandbox;
        $('welcome').hidden=true;$('logout').hidden=false;
        if(action==='register'){$('driverDialog').close();$('driverForm').reset();notice('Repartidor creado')}
        if(action==='create'){filter='open';edit(false);notice('Pedido creado');showOrder(user.orders.at(-1));return}
        if(first||action==='login'){$('workspace').hidden=false;$('login').reset()}
        if(action==='accept')filter='mine';
        if(action==='deliver'||action==='release')filter='open';
        if(!quiet || first || JSON.stringify([user.orders,user.history])!==snapshot)
            render(!quiet||first);
        if(first){
            $('locate').hidden=false;
            map.setView(center,14,{animate:false});
            locate();
        }
        if(fields.id)notice('Pedido #'+fields.id+' · '+actionText[action]);
    }catch(e){
        if(action==='logout')reset();
        if(action==='register')$('driverError').textContent=e.message;
        else if(!quiet || previous!==token)notice(e.message);
        if(quiet && user)$('mode').textContent='Sin conexión · Reintentando';
    }finally{pending=false}
}
function submit(form,action){
    $(form).addEventListener('submit',e=>{
        e.preventDefault();
        const data=Object.fromEntries(new FormData(e.currentTarget));
        if(action==='create'){
            if(!points.destination)return notice('Seleccioná un destino en el mapa');
            if(!data.description.trim())return notice('Escribí una descripción');
            Object.assign(data,points);
        }
        run(action,data);
    });
}
submit('login','login');submit('orderForm','create');submit('driverForm','register');
document.querySelectorAll('[data-login]').forEach(el=>el.onclick=()=>{
    const username=el.dataset.login;
    run('login',{username,password:username==='norte'?'demo-norte':'demo-sur'});
});
$('refresh').onclick=()=>{selected=null;run('list')};
$('logout').onclick=()=>run('logout');

function closed(j){return ['DELIVERED','CANCELLED'].includes(j.status)}
function card(job){
    const node=element('article','');
    const head=element('div','','row');
    head.append(element('strong','Pedido #'+job.id),element('span',statusText[job.status],'badge '+job.status));
    node.append(head,element('h3',job.description));
    if(job.instructions)node.append(element('p',job.instructions));
    if(job.phone)node.append(element('p','Tel. '+job.phone));
    if(job.driverName)node.append(element('p','Reparto · '+job.driverName));
    const actions=element('div','','actions');
    actions.append(button('Ver ubicación',()=>showOrder(job)));
    function add(label,action,cls=''){
        actions.append(button(label,()=>{
            if(action==='cancel'&&!confirm('¿Cancelar el pedido #'+job.id+'?'))return;
            if(action==='return'&&!confirm('¿Confirmás que el paquete volvió al centro de retiro?'))return;
            const reason=action==='interrupt'?prompt('¿Qué impidió la entrega?')?.trim():'';
            if(action==='interrupt'&&!reason)return;
            run(action,{id:job.id,reason});
        },cls));
    }
    if(user.manager){
        if(['AVAILABLE','ACCEPTED'].includes(job.status))add('Cancelar','cancel','danger');
        if(job.status==='INTERRUPTED')add('Confirmar devolución','return');
    }else if(job.status==='AVAILABLE')add('Aceptar pedido','accept');
    else if(job.driver===user.username && ['ACCEPTED','PICKED_UP'].includes(job.status)){
        const picked=job.status==='PICKED_UP';
        const point=picked?job.destination:job.pickup;
        const route=element('a',picked?'Ruta al destino ↗':'Ruta al retiro ↗','action secondary');
        route.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(point.lat+','+point.lng);
        route.target='_blank';route.rel='noopener noreferrer';actions.append(route);
        if(picked){add('Marcar entregado','deliver');add('Informar problema','interrupt','danger')}
        else{add('Confirmar retiro','pickup');add('Liberar','release','secondary')}
    }
    node.append(actions);return node;
}
function render(refit){
    const list=$('ordersList');
    snapshot=JSON.stringify([user.orders,user.history]);
    const open=user.orders.filter(j=>!closed(j));
    const tabs=user.manager?[['open','Activos',open],['done','Cerrados',user.orders.filter(closed)],['log','Actividad',user.history]]:
        [['open','Disponibles',open.filter(j=>j.status==='AVAILABLE')],['mine','Mis pedidos',open.filter(j=>j.driver===user.username)],['done','Cerrados',user.orders.filter(closed)]];
    $('tabs').replaceChildren();
    for(const [id,title,items] of tabs){
        $('tabs').append(button(title+' '+items.length,()=>{filter=id;selected=null;render(true)},filter===id?'active':''));
    }
    const jobs=tabs.find(t=>t[0]===filter)[2];
    list.replaceChildren();
    if(!jobs.length)list.append(element('p','No hay pedidos en esta vista.'));
    if(filter==='log'){
        for(const event of [...jobs].reverse()){
            const row=element('article','');
            row.append(element('strong','#'+event.id+' · '+actionText[event.action]),element('p',event.actor),
                element('small',new Date(event.at).toLocaleString('es-AR')));
            if(event.reason)row.append(element('p',event.reason));
            if(event.action==='accept')row.append(element('p','Pedidos simultáneos: '+event.active,event.active>1?'warn':''));
            list.append(row);
        }
        overview(open,refit);
    }else{
        for(const j of [...jobs].reverse())list.append(card(j));
        const focus=jobs.find(j=>j.id===selected);
        if(focus)showOrder(focus,false);else overview(jobs,refit);
    }
}
if(sandbox)$('mode').textContent='Simulación local';
if(token)run('list');
setInterval(()=>{if(user&&!document.hidden&&$('editor').hidden&&!$('driverDialog').open)run('list',{},true)},15000);
