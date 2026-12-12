package com.miladsaadat.command;
import android.appwidget.*;
import android.content.*;
import android.app.PendingIntent;
import android.widget.RemoteViews;
public class Widget extends AppWidgetProvider{
 public void onUpdate(Context ctx,AppWidgetManager manager,int[] ids){
  RemoteViews views=new RemoteViews(ctx.getPackageName(),R.layout.widget);
  views.setOnClickPendingIntent(R.id.open,PendingIntent.getActivity(ctx,1,new Intent(ctx,Main.class),PendingIntent.FLAG_IMMUTABLE));
  manager.updateAppWidget(ids,views);
 }
}
