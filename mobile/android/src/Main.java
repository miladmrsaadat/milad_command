package com.miladsaadat.command;
import android.app.Activity;
import android.os.Bundle;
import android.widget.*;
import android.view.*;
import android.webkit.*;
import android.net.Uri;
import android.content.Intent;
import android.provider.Settings;
public class Main extends Activity {
 private Files files;
 protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(files!=null)files.result(request,result,data);}
 public void onCreate(Bundle saved){
  super.onCreate(saved);
  LinearLayout layout=new LinearLayout(this);
  layout.setOrientation(LinearLayout.VERTICAL);
  layout.setBackgroundColor(0xff07221f);
  layout.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  Button floating=new Button(this);
  floating.setText("میانبر شناور • روشن / خاموش");
  floating.setOnClickListener(v->{
   Intent service=new Intent(this,Bubble.class);
   if(stopService(service))return;
   if(Settings.canDrawOverlays(this))startForegroundService(service);
   else startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));
  });
  layout.addView(floating);
  WebView web=new WebView(this);
  layout.addView(web,new LinearLayout.LayoutParams(-1,0,1f));
  setContentView(layout);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.getSettings().setMediaPlaybackRequiresUserGesture(false);
  web.addJavascriptInterface(new Usb(web),"MiladUsb");
  files=new Files(this,web);web.setWebChromeClient(files);web.addJavascriptInterface(files,"MiladFiles");
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
    if("https".equals(r.getUrl().getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(android.content.ActivityNotFoundException ignored){}
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    if("https://appassets.androidplatform.net/index.html".equals(r.getUrl().toString()))
     try{WebResourceResponse response=new WebResourceResponse("text/html","UTF-8",getAssets().open("Milad-Command.html"));response.setResponseHeaders(java.util.Collections.singletonMap("Content-Security-Policy","default-src 'none'; img-src data:; media-src data: blob:; style-src 'unsafe-inline'; font-src data:; script-src 'unsafe-inline'; frame-src 'none'"));return response;}catch(java.io.IOException ignored){}
    return null;
   }
  });
  web.loadUrl("https://appassets.androidplatform.net/index.html");
 }
}
