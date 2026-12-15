package com.mauriciojf.deliveryHub;

import static org.junit.jupiter.api.Assertions.*;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class DispatchTest {
    private static JsonNode request(String action,int id){
        return Dispatch.JSON.valueToTree(Map.of("action",action,"id",id));
    }
    @Test void workflowAndIsolation() throws Exception {
        var state=Dispatch.seed();
        for(var who:new String[]{"lucas","sofia","norte","ana"})
            state.sessions.put(who,new Dispatch.Session(who,Long.MAX_VALUE));
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("cancel",1),"norte"));
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("accept",1),"sofia"));
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("create",1),"lucas"));
        assertEquals(2,((java.util.List<?>)Dispatch.process(state,request("list",0),"norte").get("orders")).size());
        Dispatch.process(state,request("accept",1),"lucas");
        Dispatch.process(state,request("accept",2),"lucas");
        assertEquals(2,state.history.get("Distrito Sur").getLast().active());
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("accept",1),"ana"));
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("pickup",1),"ana"));
        Dispatch.process(state,request("release",2),"lucas");
        Dispatch.process(state,request("pickup",1),"lucas");
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("release",1),"lucas"));
        Dispatch.process(state,Dispatch.JSON.valueToTree(Map.of("action","interrupt","reason","Ausente","id",1)),"lucas");
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("accept",1),"ana"));
        Dispatch.process(state,request("return",1),"sofia");
        for(var op:new String[]{"accept","pickup","deliver"})Dispatch.process(state,request(op,1),"ana");
        assertEquals("DELIVERED",state.orders.getFirst().status.name());
        assertThrows(IllegalArgumentException.class,()->Dispatch.process(state,request("cancel",1),"sofia"));
        assertTrue(Dispatch.process(state,request("list",0),"unknown").containsKey("expired"));
    }
    @Test void functionUrlAssets() throws Exception {
        for(String path:new String[]{"/","/css/style.css","/js/app.js","/vendor/leaflet.js","/vendor/leaflet.css","/js/sandbox.js","/.deliveryhub.json"}){
            var response=new Api().handleRequest(Map.of("rawPath",path,"requestContext",Map.of("http",Map.of("method","GET")),"headers",Map.of()));
            assertEquals(path.contains("json")?404:200,response.get("statusCode"));
        }
    }
}
