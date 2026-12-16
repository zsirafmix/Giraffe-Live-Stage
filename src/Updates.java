package hu.giraffeland.livestage.preview;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.os.Build;
import android.net.Uri;
import android.provider.Settings;
import android.widget.Toast;
import java.io.*;
import java.util.Arrays;
import java.net.*;
final class Updates {
 final Main a;
 boolean busy,manual;
 Release pending;
 Updates(Main activity){a=activity;}
 void say(String text){Toast.makeText(a,text,Toast.LENGTH_LONG).show();}
 void post(Runnable action){a.runOnUiThread(()->{if(!a.isDestroyed()&&!a.isFinishing())action.run();});}
 static void transfer(String url,OutputStream out,int limit)throws IOException{
   HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
   c.setConnectTimeout(8000);c.setReadTimeout(12000);c.setUseCaches(false);
   c.setRequestProperty("Cache-Control","no-cache");
   try{
     if(c.getResponseCode()!=200||!"https".equals(c.getURL().getProtocol()))throw new IOException();
     try(InputStream in=c.getInputStream()){
       byte[] b=new byte[16384];int n;
       while((n=in.read(b))!=-1){if((limit-=n)<0)throw new IOException();out.write(b,0,n);}
     }
   }finally{c.disconnect();}
 }
 void check(boolean user){
   if(user){manual=true;say("Frissítések keresése…");}
   if(busy)return;
   busy=true;manual=user;
   new Thread(()->{
     try{
       ByteArrayOutputStream out=new ByteArrayOutputStream();
       transfer(Release.URL,out,5000000);
       String html=out.toString("UTF-8");
       if(!html.contains("_DRIVE_ivd")&&!html.contains("data-id=\""+Release.FOLDER))throw new IOException();
       String version=a.getPackageManager().getPackageInfo(a.getPackageName(),0).versionName;
       Release r=Release.latest(html,version);
       post(()->{
         busy=false;
         if(r==null){if(manual)say("Nincs újabb látható APK a Drive-mappában. Telepítve: "+version);return;}
         new AlertDialog.Builder(a).setTitle("Frissítés érhető el")
          .setMessage("Giraffe Live Stage "+version+" → "+r.version+"\nLetöltöd az új verziót?")
          .setNegativeButton("Később",null).setPositiveButton("Letöltés",(d,i)->download(r)).show();
       });
     }catch(Exception e){post(()->{busy=false;if(manual)say("A Drive-mappa most nem ellenőrizhető. Próbáld újra később.");});}
   },"DriveCheck").start();
 }
 void verify(File file,Release r)throws Exception{
   PackageManager pm=a.getPackageManager();
   PackageInfo old=pm.getPackageInfo(a.getPackageName(),PackageManager.GET_SIGNATURES);
   PackageInfo apk=pm.getPackageArchiveInfo(file.getPath(),PackageManager.GET_SIGNATURES);
   if(apk==null||!old.packageName.equals(apk.packageName)||!r.version.equals(apk.versionName)
    ||apk.versionCode<=old.versionCode||old.signatures==null||old.signatures.length==0
    ||!Arrays.equals(old.signatures,apk.signatures))throw new SecurityException();
 }
 void download(Release r){
   if(busy)return;
   busy=true;say("Frissítés letöltése…");
   new Thread(()->{
     File tmp=new File(a.getCacheDir(),"update.part");
     try{
       try(FileOutputStream out=new FileOutputStream(tmp)){
         transfer("https://drive.usercontent.google.com/download?export=download&confirm=t&id="+r.id,out,64000000);
       }
       verify(tmp,r);
       if(!tmp.renameTo(ApkProvider.file(a)))throw new IOException();
       post(()->{busy=false;install(r);});
     }catch(Exception e){tmp.delete();post(()->{busy=false;say("A frissítés letöltése vagy ellenőrzése sikertelen. Telepítés nem indult.");});}
   },"DriveDownload").start();
 }
 void install(Release r){
   try{
     if(Build.VERSION.SDK_INT>=26&&!a.getPackageManager().canRequestPackageInstalls()){
       pending=r;
       say("Engedélyezd a telepítést a Giraffe Live Stage számára.");
       try{
         a.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+a.getPackageName())),81);
       }catch(Exception ex){
         pending=null;
         try{a.startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));}
         catch(Exception ignored){say("Ismeretlen forrás engedélyezése nem indítható ezen az eszközön.");}
       }
       return;
     }
     verify(ApkProvider.file(a),r);
     a.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(ApkProvider.URI,ApkProvider.MIME).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
   }catch(Exception e){say("A telepítő nem indítható el.");}
 }
 void resumeInstall(){
   Release r=pending;pending=null;
   if(r!=null&&Build.VERSION.SDK_INT>=26&&a.getPackageManager().canRequestPackageInstalls())install(r);
   else say("A telepítés elmaradt.");
 }
}
