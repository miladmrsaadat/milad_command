package com.miladsaadat.command;
import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.database.Cursor;
import android.webkit.*;
import android.widget.Toast;
import java.util.UUID;
import org.json.JSONObject;

// Only user-selected document grants are stored. No paths or intents are accepted from the web layer.
final class Files extends WebChromeClient {
 private final Activity host;
 private final WebView view;
 private final SharedPreferences grants;
 private ValueCallback<Uri[]> callback;
 Files(Activity a,WebView web){
  host=a;view=web;grants=a.getSharedPreferences("grants",0);
 }
 @JavascriptInterface public void pick(boolean file){
  host.runOnUiThread(()->{
   Intent i=new Intent(file?Intent.ACTION_OPEN_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT_TREE);
   if(file)i.addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
   i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
   try{host.startActivityForResult(i,file?41:42);}catch(ActivityNotFoundException e){failed();}
  });
 }
 @JavascriptInterface public void show(String id){
  host.runOnUiThread(()->{
   String raw=grants.getString(id,null);
   if(raw==null){failed();return;}
   Uri uri=Uri.parse(raw);
   try{
    if(DocumentsContract.isTreeUri(uri)){
     host.startActivity(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).putExtra(DocumentsContract.EXTRA_INITIAL_URI,uri));
    }else{
     String type=host.getContentResolver().getType(uri);
     if(type==null||"application/vnd.android.package-archive".equals(type)){failed();return;}
     host.startActivity(Intent.createChooser(new Intent(Intent.ACTION_VIEW).setDataAndType(uri,type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),null));
    }
   }catch(RuntimeException e){failed();}
  });
 }
 @JavascriptInterface public void forget(String id){
  String raw=grants.getString(id,null);
  grants.edit().remove(id).apply();
  if(raw!=null&&!grants.getAll().containsValue(raw)){
   try{host.getContentResolver().releasePersistableUriPermission(Uri.parse(raw),Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(SecurityException ignored){}
  }
 }
 private void failed(){Toast.makeText(host,"دسترسی به فایل یا پوشه ممکن نیست",Toast.LENGTH_LONG).show();}
 public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> next,FileChooserParams params){
  if(callback!=null)callback.onReceiveValue(null);
  callback=next;
  try{host.startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType(java.util.Arrays.asList(params.getAcceptTypes()).contains("audio/*")?"audio/*":java.util.Arrays.asList(params.getAcceptTypes()).contains("application/json")?"application/json":"image/*").addCategory(Intent.CATEGORY_OPENABLE),43);}
  catch(ActivityNotFoundException ex){callback.onReceiveValue(null);callback=null;}
  return true;
 }
 void result(int request,int result,Intent intent){
  Uri uri=result==Activity.RESULT_OK&&intent!=null?intent.getData():null;
  if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
  if(request==43){
   if(callback!=null)callback.onReceiveValue(uri==null?null:new Uri[]{uri});
   callback=null;return;
  }
  if(uri==null||(request!=41&&request!=42))return;
  try{
   ContentResolver resolver=host.getContentResolver();
   resolver.takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);
   Uri doc=request==41?uri:DocumentsContract.buildDocumentUriUsingTree(uri,DocumentsContract.getTreeDocumentId(uri));
   String name=request==41?"File":"Folder";
   try(Cursor c=resolver.query(doc,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
    if(c!=null&&c.moveToFirst()&&!c.isNull(0))name=c.getString(0);
   }
   String id=UUID.randomUUID().toString();
   grants.edit().putString(id,uri.toString()).apply();
   JSONObject detail=new JSONObject().put("id",id).put("name",name).put("image","").put("file",request==41);
   view.evaluateJavascript("window.dispatchEvent(new CustomEvent('milad-document',{detail:"+detail+"}))",null);
  }catch(Exception e){failed();}
 }
}
