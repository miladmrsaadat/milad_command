package com.miladsaadat.command;
import android.app.*;
import android.content.*;
import android.graphics.PixelFormat;
import android.os.IBinder;
import android.view.*;
import android.widget.*;
public class Bubble extends Service{
 WindowManager windows;
 LinearLayout bar;
 public IBinder onBind(Intent i){return null;}
 public void onCreate(){
  super.onCreate();
  String id="milad-dock";
  getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(id,"Milad dock",NotificationManager.IMPORTANCE_LOW));
  startForeground(23,new Notification.Builder(this,id).setSmallIcon(R.drawable.milad).setContentTitle("میلاد کامند • میانبر فعال است").setOngoing(true).build());
  windows=getSystemService(WindowManager.class);
  int size=(int)(48*getResources().getDisplayMetrics().density);
  WindowManager.LayoutParams params=new WindowManager.LayoutParams(size,2*size,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);
  params.gravity=Gravity.END|Gravity.CENTER_VERTICAL;
  bar=new LinearLayout(this);bar.setOrientation(LinearLayout.VERTICAL);bar.setBackgroundColor(0xe5092924);
  ImageView open=new ImageView(this);open.setImageResource(R.drawable.milad);open.setContentDescription("باز کردن میلاد کامند");
  open.setOnClickListener(v->startActivity(new Intent(this,Main.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)));
  bar.addView(open,size,size);
  Button close=new Button(this);close.setText("×");close.setContentDescription("بستن میانبر");close.setOnClickListener(v->stopSelf());bar.addView(close,size,size);
  try{windows.addView(bar,params);}catch(SecurityException ex){stopSelf();}
 }
 public int onStartCommand(Intent i,int flags,int startId){return START_NOT_STICKY;}
 public void onDestroy(){if(bar!=null&&bar.isAttachedToWindow())windows.removeView(bar);super.onDestroy();}
}
