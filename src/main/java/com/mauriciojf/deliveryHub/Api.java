package com.mauriciojf.deliveryHub;

import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.nio.charset.StandardCharsets;

@RestController
public class Api {
    @PostMapping(path="/api",consumes="application/json",produces="application/json")
    public String api(@RequestBody String data,@RequestHeader(value="x-session",defaultValue="") String token){
        return Dispatch.handle(data,token);
    }

    // Lambda Function URL payload v2. Only bundled public assets can be served.
    public Map<String,Object> handleRequest(Map<String,Object> request) throws Exception {
        String path=(String)request.get("rawPath");
        Map<?,?> context=(Map<?,?>)request.get("requestContext");
        String method=(String)((Map<?,?>)context.get("http")).get("method");
        Map<?,?> headers=(Map<?,?>)request.get("headers");
        if("/api".equals(path) && "POST".equals(method) && String.valueOf(headers.get("content-type")).startsWith("application/json")){
            String body=(String)request.get("body");
            if(Boolean.TRUE.equals(request.get("isBase64Encoded")) && body!=null)
                body=new String(Base64.getDecoder().decode(body),StandardCharsets.UTF_8);
            String token=Objects.toString(headers.get("x-session"),"");
            return response(200,"application/json",Dispatch.handle(body,token));
        }
        if("/".equals(path))path="/index.html";
        String type=switch(path){
            case "/index.html" -> "text/html";
            case "/css/style.css", "/vendor/leaflet.css" -> "text/css";
            case "/js/app.js", "/vendor/leaflet.js", "/js/sandbox.js" -> "text/javascript";
            default -> null;
        };
        if(type==null||!"GET".equals(method))return response(404,"text/plain","No encontrado");
        try(var stream=Api.class.getResourceAsStream("/static"+path)){
            return response(200,type,new String(stream.readAllBytes(),StandardCharsets.UTF_8));
        }
    }
    private Map<String,Object> response(int status,String type,String body){
        return Map.of("statusCode",status,"headers",Map.of("Content-Type",type+"; charset=utf-8",
            "Cache-Control","no-store","X-Content-Type-Options","nosniff"),"body",body);
    }
}
