package hu.giraffeland.livestage.preview;
import android.app.*;
import android.content.*;
import android.os.*;
import android.media.*;
import android.media.audiofx.Visualizer;
import android.webkit.*;
import android.net.Uri;
import org.json.JSONObject;
import android.view.View;
public class Main extends Activity {
 static final int IMMERSIVE=View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|
 View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|
 View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
 WebView w; MediaPlayer p; Visualizer v; volatile int level,bass,mid,high,rms,zcrRate,vocal; boolean full; AudioManager am; Handler h=new Handler(Looper.getMainLooper());
 AudioManager.OnAudioFocusChangeListener focus=x->{if(x<0) runOnUiThread(()->stop());};
 void js(String s){if(w!=null)w.evaluateJavascript(s,null);}
 void release(){if(refresh!=null){h.removeCallbacks(refresh);refresh=null;}if(v!=null){v.release();v=null;}bass=mid=high=level=rms=zcrRate=vocal=0;if(p!=null){p.release();p=null;}}
 void stop(){release();am.abandonAudioFocus(focus);js("state('idle')");}
 void visual(){
 if(p==null||v!=null||checkSelfPermission("android.permission.RECORD_AUDIO")!=0)return;
 try{v=new Visualizer(p.getAudioSessionId());v.setCaptureSize(Visualizer.getCaptureSizeRange()[1]);
 int result=v.setDataCaptureListener(new Visualizer.OnDataCaptureListener(){
 public void onWaveFormDataCapture(Visualizer a,byte[] b,int r){
  int max=0,cross=0; long sq=0; int prev=0;
  for(int i=0;i<b.length;i++){
   int s=(b[i]&255)-128;
   int abs=Math.abs(s);
   if(abs>max)max=abs;
   sq+=s*s;
   if(i>0&&((s>=0&&prev<0)||(s<0&&prev>=0)))cross++;
   prev=s;
  }
  level=max;
  rms=b.length>0?(int)Math.sqrt(sq/(double)b.length):0;
  zcrRate=b.length>1?(cross*1000)/(b.length-1):0;
 }
 public void onFftDataCapture(Visualizer a,byte[] b,int r){
 int sum=0,msum=0,hsum=0,vsum=0;
 for(int k=2;k<Math.min(10,b.length);k++)sum+=b[k]*b[k];
 for(int k=6;k<Math.min(28,b.length);k++)vsum+=b[k]*b[k];
 for(int k=10;k<Math.min(44,b.length);k++)msum+=b[k]*b[k];
 for(int k=44;k<Math.min(128,b.length);k++)hsum+=b[k]*b[k];
 bass=(int)Math.sqrt(sum);mid=(int)Math.sqrt(msum);high=(int)Math.sqrt(hsum);vocal=(int)Math.sqrt(vsum);
 }
 },Math.min(20000,Visualizer.getMaxCaptureRate()),true,true);if(result!=0||v.setEnabled(true)!=0)throw new IllegalStateException();js("sync(true)");}catch(Exception e){js("sync(false)");}}
 Runnable refresh;
 void pollTitle(MediaPlayer owner,String url){
   if(owner!=p||!url.startsWith("http"))return;
   new Thread(()->{
     String value;
     try{value=Icy.fetch(url);}catch(Exception ignored){value="";}
     final String title=value;
     h.post(()->{
       if(owner!=p)return;
       js("songChanged("+JSONObject.quote(url)+","+JSONObject.quote(title)+")");
       refresh=()->pollTitle(owner,url);
       h.postDelayed(refresh,title.isEmpty()?45000:20000);
     });
   },"IcyTitle").start();
 }
 void play(String url){
 release();js("sync(false)");
 if(am.requestAudioFocus(focus,AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN)!=1){js("state('error')");return;}
 MediaPlayer m=p=new MediaPlayer();
 try{m.setAudioStreamType(AudioManager.STREAM_MUSIC);
 m.setOnPreparedListener(a->{if(p==a){a.start();js("state('playing')");visual();pollTitle(a,url);}});
 m.setOnCompletionListener(a->{if(a==p)stop();});
 m.setOnErrorListener((a,b,c)->{if(p==a){release();js("state('error')");}return true;});
 m.setDataSource(this,Uri.parse(url));m.prepareAsync();
 h.postDelayed(()->{if(p==m&&!m.isPlaying()){release();js("state('error')");}},16000);
 }catch(Exception e){release();js("state('error')");}}
 void concert(boolean show){
 full=show;
 getWindow().getDecorView().setSystemUiVisibility(show?IMMERSIVE:0);
 if(show)getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
 else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
 setRequestedOrientation(show?android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:
 android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
 }
 public void onWindowFocusChanged(boolean focus){
 super.onWindowFocusChanged(focus);
 if(focus&&full)getWindow().getDecorView().setSystemUiVisibility(IMMERSIVE);
 }
 public class Player {
 @JavascriptInterface public void update(){runOnUiThread(()->updates.check(true));}
 @JavascriptInterface public int low(){return bass;}
 @JavascriptInterface public int mids(){return mid;}
 @JavascriptInterface public int highs(){return high;}
 @JavascriptInterface public int rms(){return rms;}
 @JavascriptInterface public int zcr(){return zcrRate;}
 @JavascriptInterface public int vocal(){return vocal;}
 @JavascriptInterface public void screen(boolean show){runOnUiThread(()->concert(show));}
 @JavascriptInterface public void stream(String u){if(u.matches("https?://.+"))runOnUiThread(()->play(u));}
 @JavascriptInterface public void end(){runOnUiThread(()->stop());}
 @JavascriptInterface public int energy(){return level;}
 @JavascriptInterface public void allow(){runOnUiThread(()->{if(checkSelfPermission("android.permission.RECORD_AUDIO")!=0)requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},7);else visual();});}
 @JavascriptInterface public void file(){runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("audio/*").addCategory(Intent.CATEGORY_OPENABLE),9));}
 @JavascriptInterface public void drive(){runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(Release.URL)));}catch(Exception e){}});}
 @JavascriptInterface public void lookupArtist(String n){bandStore.lookupArtistAsync(n);}
 @JavascriptInterface public void syncBands(){bandStore.syncRemoteDbAsync(true);}
 @JavascriptInterface public String cachedBands(){return bandStore.readCachedRemoteDb();}
 @JavascriptInterface public String cachedLookups(){return bandStore.readLookupCache();}
 }
 public void onRequestPermissionsResult(int code,String[] a,int[] b){if(b.length>0&&b[0]==0)visual();else js("sync(false)");}
 protected void onActivityResult(int code,int res,Intent data){if(code==81){updates.resumeInstall();return;}if(code==9&&res==RESULT_OK&&data!=null&&data.getData()!=null){
 Uri u=data.getData();String name=u.getLastPathSegment();
 try(android.database.Cursor c=getContentResolver().query(u,null,null,null,null)){if(c!=null&&c.moveToFirst())name=c.getString(c.getColumnIndexOrThrow("_display_name"));}catch(Exception ignored){}
 Id3.Meta meta=new Id3.Meta();
 try(java.io.InputStream in=getContentResolver().openInputStream(u)){meta=Id3.readStream(in);}catch(Exception ignored){}
 JSONObject jm=new JSONObject();
 try{jm.put("artist",meta.artist);jm.put("title",meta.title);jm.put("year",meta.year);jm.put("file",name==null?"":name);}catch(Exception ignored){}
 String display=(!meta.artist.isEmpty()&&!meta.title.isEmpty())?(meta.artist+" – "+meta.title):name;
 js("localSong("+JSONObject.quote(display)+","+jm.toString()+")");play(u.toString());}}
 Updates updates; BandStore bandStore;
 public void onCreate(Bundle b){super.onCreate(b);updates=new Updates(this);updates.check(false);bandStore=new BandStore(this);bandStore.syncRemoteDbAsync(false);am=(AudioManager)getSystemService(AUDIO_SERVICE);w=new WebView(this);setContentView(w);
 w.setBackgroundColor(0xff101218);w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);w.getSettings().setAllowFileAccess(true);
 w.setWebChromeClient(new WebChromeClient());w.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}});
 w.addJavascriptInterface(new Player(),"Native");w.loadUrl("file:///android_asset/index.html");}
 public void onBackPressed(){if(full)js("showList()");else if(w.getHeight()>0)moveTaskToBack(true);}
 protected void onDestroy(){release();am.abandonAudioFocus(focus);h.removeCallbacksAndMessages(null);w.destroy();w=null;super.onDestroy();}
}
