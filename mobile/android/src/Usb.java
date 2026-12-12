package com.miladsaadat.command;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

// Optional developer USB reverse tunnel. The JS caller cannot supply hosts or paths.
public final class Usb {
 private final WebView view;
 public Usb(WebView v){view=v;}
 @JavascriptInterface public void request(String id,boolean capture,String code,String body){
  if(!id.matches("[0-9a-f-]{36}")||body.length()>50000||!code.matches("[A-Za-z0-9_-]{24}"))return;
  new Thread(()->{
   HttpURLConnection conn=null;
   try{
    URL url=new URL("http://127.0.0.1:8765/v1/"+(capture?"capture":"snapshot"));
    conn=(HttpURLConnection)url.openConnection(Proxy.NO_PROXY);
    conn.setConnectTimeout(1200);conn.setReadTimeout(8000);
    conn.setInstanceFollowRedirects(false);
    conn.setRequestMethod("POST");conn.setDoOutput(true);
    conn.setRequestProperty("Content-Type","application/json");
    conn.setRequestProperty("Origin","https://appassets.androidplatform.net");
    conn.setRequestProperty("Authorization","Bearer "+code);
    try(OutputStream out=conn.getOutputStream()){out.write(body.getBytes(StandardCharsets.UTF_8));}
    int status=conn.getResponseCode();
    if(status!=200){reply(id,status,"null");return;}
    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
    try(InputStream in=conn.getInputStream()){
     byte[] block=new byte[4096];int n;
     while((n=in.read(block))!=-1){if(bytes.size()+n>1000000)throw new IOException();bytes.write(block,0,n);}
    }
    reply(id,status,bytes.toString("UTF-8"));
   }catch(IOException e){reply(id,503,"null");}finally{if(conn!=null)conn.disconnect();}
  }).start();
 }
 private void reply(String id,int status,String data){
  String message="window.dispatchEvent(new CustomEvent('usb-"+id+"',{detail:{status:"+status+",body:"+JSONObject.quote(data)+"}}))";
  view.post(()->view.evaluateJavascript(message,null));
 }
}
