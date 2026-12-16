package hu.giraffeland.livestage.preview;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.os.*;
import android.media.*;
import android.media.audiofx.Visualizer;
import android.webkit.*;
import android.net.Uri;
import android.view.KeyEvent;
import android.view.View;
import android.widget.Toast;
import org.json.JSONObject;

public class Main extends Activity {
 static final int IMMERSIVE=View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|
  View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|
  View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
 WebView w; MediaPlayer p; Visualizer v;
 volatile int level,bass,mid,high,rms,zcrRate,vocal;
 volatile double slowPeak=6.0,volGain=1.0;
 volatile long playStartedAt;
 volatile boolean gotSignal;
 boolean full,isTv,isProjector,isLowRam;
 AudioManager am;
 Handler h=new Handler(Looper.getMainLooper());
 AudioManager.OnAudioFocusChangeListener focus=x->{if(x<0)runOnUiThread(()->stop());};

 void js(String s){if(w!=null)w.evaluateJavascript(s,null);}

 void releaseVisualizer(){
  if(v!=null){
   try{v.setEnabled(false);}catch(Exception ignored){}
   try{v.release();}catch(Exception ignored){}
   v=null;
  }
  bass=mid=high=level=rms=zcrRate=vocal=0;
  slowPeak=6.0;volGain=1.0;
 }

 void release(){
  if(refresh!=null){h.removeCallbacks(refresh);refresh=null;}
  releaseVisualizer();
  gotSignal=false;playStartedAt=0;
  if(p!=null){try{p.release();}catch(Exception ignored){}p=null;}
 }

 void stop(){release();am.abandonAudioFocus(focus);js("sync(false);state('idle')");}

 void visual(){
  if(p==null||v!=null)return;
  if(checkSelfPermission("android.permission.RECORD_AUDIO")!=0){
   SharedPreferences sp=getSharedPreferences("gls_prefs",MODE_PRIVATE);
   if(!sp.getBoolean("askedAudioPerm",false)){
    sp.edit().putBoolean("askedAudioPerm",true).apply();
    requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},7);
   }
   return;
  }
  try{
   v=new Visualizer(p.getAudioSessionId());
   int[] range=Visualizer.getCaptureSizeRange();
   int capSize=1024;
   if(range!=null&&range.length>=2)capSize=Math.max(range[0],Math.min(range[1],1024));
   v.setCaptureSize(capSize);
   try{v.setScalingMode(Visualizer.SCALING_MODE_AS_PLAYED);}catch(Exception ignored){}
   int result=v.setDataCaptureListener(new Visualizer.OnDataCaptureListener(){
    public void onWaveFormDataCapture(Visualizer a,byte[] b,int r){
     int max=0,cross=0,lastSign=0; long sq=0;
     for(int i=0;i<b.length;i++){
      int s=(b[i]&255)-128;
      int abs=Math.abs(s);
      if(abs>max)max=abs;
      sq+=s*s;
      if(s>2){if(lastSign<0)cross++;lastSign=1;}
      else if(s<-2){if(lastSign>0)cross++;lastSign=-1;}
     }
     if(max>1)gotSignal=true;
     double pk=Math.max(max,Math.max(6.0,slowPeak*0.99));
     slowPeak=pk;
     double gain=Math.min(8.0,92.0/pk);
     volGain=gain;
     level=Math.min(127,(int)Math.round(max*gain));
     double rmsRaw=b.length>0?Math.sqrt(sq/(double)b.length):0.0;
     rms=Math.min(64,(int)Math.round(rmsRaw*gain));
     zcrRate=b.length>1?(cross*1000)/(b.length-1):0;
    }
    public void onFftDataCapture(Visualizer a,byte[] b,int r){
     int n=b.length;
     if(n<8)return;
     double sr=r>0?(r/1000.0):44100.0;
     double binHz=sr/n;
     double gain=volGain;
     double bassMaxHz=Math.max(105.0,binHz*1.1);
     double bSum=0,vSum=0,mSum=0,hSum=0;
     int bCnt=0,vCnt=0,mCnt=0,hCnt=0;
     for(int k=1;2*k+1<n;k++){
      double freq=k*binHz;
      if(freq>9000.0)break;
      double re=b[2*k],im=b[2*k+1];
      double mag=Math.hypot(re,im);
      if(mag>0.5)gotSignal=true;
      double magEff=Math.max(0.0,mag*gain-0.8);
      double val=Math.min(255.0,55.0*Math.log1p(magEff*1.4));
      if(freq>=35.0&&freq<=bassMaxHz){bSum+=val;bCnt++;}
      if(freq>=260.0&&freq<=2200.0){vSum+=val;vCnt++;}
      if(freq>=450.0&&freq<=2400.0){mSum+=val;mCnt++;}
      if(freq>=3200.0&&freq<=8500.0){hSum+=val;hCnt++;}
     }
     bass=bCnt>0?(int)Math.round((bSum/bCnt)*0.42):0;
     vocal=vCnt>0?(int)Math.round((vSum/vCnt)*0.75):0;
     mid=mCnt>0?(int)Math.round((mSum/mCnt)*0.65):0;
     high=hCnt>0?(int)Math.round((hSum/hCnt)*0.75):0;
    }
   },Math.min(20000,Visualizer.getMaxCaptureRate()),true,true);
   if(result!=0||v.setEnabled(true)!=0)throw new IllegalStateException();
   js("sync(true)");
  }catch(Exception e){
   releaseVisualizer();
   js("sync(false)");
  }
 }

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
  try{
   m.setAudioStreamType(AudioManager.STREAM_MUSIC);
   m.setOnPreparedListener(a->{
    if(p==a){
     playStartedAt=SystemClock.uptimeMillis();
     a.start();
     js("state('playing')");
     visual();
     pollTitle(a,url);
    }
   });
   m.setOnCompletionListener(a->{if(a==p)stop();});
   m.setOnErrorListener((a,b,c)->{if(p==a){release();js("state('error')");}return true;});
   m.setDataSource(this,Uri.parse(url));m.prepareAsync();
   h.postDelayed(()->{if(p==m&&!m.isPlaying()){release();js("state('error')");}},16000);
  }catch(Exception e){release();js("state('error')");}
 }

 void concert(boolean show){
  full=show;
  getWindow().getDecorView().setSystemUiVisibility(show?IMMERSIVE:0);
  if(show)getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  if(!isTv&&getPackageManager().hasSystemFeature(PackageManager.FEATURE_SCREEN_PORTRAIT)){
   setRequestedOrientation(show?android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:
    android.content.pm.ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
  }
 }

 public void onWindowFocusChanged(boolean focus){
  super.onWindowFocusChanged(focus);
  if(focus&&full)getWindow().getDecorView().setSystemUiVisibility(IMMERSIVE);
 }

 void detectHardwareProfile(){
  UiModeManager um=(UiModeManager)getSystemService(UI_MODE_SERVICE);
  boolean uiTv=um!=null&&um.getCurrentModeType()==Configuration.UI_MODE_TYPE_TELEVISION;
  PackageManager pm=getPackageManager();
  boolean noTouch=!pm.hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN);
  String fp=(Build.MANUFACTURER+" "+Build.MODEL+" "+Build.DEVICE+" "+Build.BRAND+" "+Build.HARDWARE).toLowerCase();
  isProjector=fp.matches(".*(wanbo|dali|xgimi|dangbei|jmgo|formovie|fengmi|wemax|projector|nebula|freestyle|epson|benq|optoma|viewsonic|hy300|hy320|magcubic|blitzwolf|allwinner|transpeed|salange|aubor|toptro|wimius|yaber|elephas|happrun|vankyo|apeman|groview|fangor).*");
  isTv=uiTv||noTouch||pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK)||fp.matches(".*(bravia|shield|mibox|chromecast|googletv|androidtv|tvbox|amlogic|mstar).*");
  ActivityManager actMgr=(ActivityManager)getSystemService(ACTIVITY_SERVICE);
  ActivityManager.MemoryInfo mi=new ActivityManager.MemoryInfo();
  if(actMgr!=null){
   actMgr.getMemoryInfo(mi);
   isLowRam=actMgr.isLowRamDevice()||(mi.totalMem>0&&mi.totalMem<=2300000000L);
  }
 }

 public class Player {
  @JavascriptInterface public void update(){runOnUiThread(()->updates.check(true));}
  @JavascriptInterface public int low(){return bass;}
  @JavascriptInterface public int mids(){return mid;}
  @JavascriptInterface public int highs(){return high;}
  @JavascriptInterface public int rms(){return rms;}
  @JavascriptInterface public int zcr(){return zcrRate;}
  @JavascriptInterface public int vocal(){return vocal;}
  @JavascriptInterface public boolean signalActive(){return gotSignal||(playStartedAt>0&&SystemClock.uptimeMillis()-playStartedAt<2500L);}
  @JavascriptInterface public String deviceProfile(){
   try{
    return new JSONObject().put("tv",isTv).put("projector",isProjector).put("lowRam",isLowRam).toString();
   }catch(Exception e){return "{}";}
  }
  @JavascriptInterface public void screen(boolean show){runOnUiThread(()->concert(show));}
  @JavascriptInterface public void stream(String u){if(u.matches("https?://.+"))runOnUiThread(()->play(u));}
  @JavascriptInterface public void end(){runOnUiThread(()->stop());}
  @JavascriptInterface public void minimize(){runOnUiThread(()->moveTaskToBack(true));}
  @JavascriptInterface public int energy(){return level;}
  @JavascriptInterface public void allow(){
   runOnUiThread(()->{
    if(v!=null){
     releaseVisualizer();
     js("sync(false)");
     return;
    }
    if(checkSelfPermission("android.permission.RECORD_AUDIO")!=0){
     requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},7);
    }else visual();
   });
  }
  @JavascriptInterface public void file(){
   runOnUiThread(()->{
    try{
     startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("audio/*").addCategory(Intent.CATEGORY_OPENABLE),9);
    }catch(Exception e){
     Toast.makeText(Main.this,"Ezen az eszközön nem érhető el helyi fájlválasztó.",Toast.LENGTH_LONG).show();
    }
   });
  }
  @JavascriptInterface public void drive(){runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(Release.URL)));}catch(Exception e){}});}
  @JavascriptInterface public void lookupArtist(String n){bandStore.lookupArtistAsync(n);}
  @JavascriptInterface public void syncBands(){bandStore.syncRemoteDbAsync(true);}
  @JavascriptInterface public String cachedBands(){return bandStore.readCachedRemoteDb();}
  @JavascriptInterface public String cachedLookups(){return bandStore.readLookupCache();}
 }

 public void onRequestPermissionsResult(int code,String[] a,int[] b){if(b.length>0&&b[0]==0)visual();else js("sync(false)");}

 protected void onActivityResult(int code,int res,Intent data){
  if(code==81){updates.resumeInstall();return;}
  if(code==9&&res==RESULT_OK&&data!=null&&data.getData()!=null){
   Uri u=data.getData();String name=u.getLastPathSegment();
   try(android.database.Cursor c=getContentResolver().query(u,null,null,null,null)){if(c!=null&&c.moveToFirst())name=c.getString(c.getColumnIndexOrThrow("_display_name"));}catch(Exception ignored){}
   Id3.Meta meta=new Id3.Meta();
   try(java.io.InputStream in=getContentResolver().openInputStream(u)){meta=Id3.readStream(in);}catch(Exception ignored){}
   JSONObject jm=new JSONObject();
   try{jm.put("artist",meta.artist);jm.put("title",meta.title);jm.put("year",meta.year);jm.put("file",name==null?"":name);}catch(Exception ignored){}
   String display=(!meta.artist.isEmpty()&&!meta.title.isEmpty())?(meta.artist+" – "+meta.title):name;
   js("localSong("+JSONObject.quote(display)+","+jm.toString()+")");play(u.toString());
  }
 }

 @Override
 public boolean dispatchKeyEvent(KeyEvent e){
  if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0){
   int kc=e.getKeyCode();
   if(full&&(kc==KeyEvent.KEYCODE_DPAD_CENTER||kc==KeyEvent.KEYCODE_ENTER)){js("showList()");return true;}
   if(kc==KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE||kc==KeyEvent.KEYCODE_MEDIA_PLAY||kc==KeyEvent.KEYCODE_MEDIA_PAUSE){js("togglePlay()");return true;}
   if(kc==KeyEvent.KEYCODE_MEDIA_STOP){stop();return true;}
   if(kc==KeyEvent.KEYCODE_MEDIA_NEXT||kc==KeyEvent.KEYCODE_CHANNEL_UP){js("step(1)");return true;}
   if(kc==KeyEvent.KEYCODE_MEDIA_PREVIOUS||kc==KeyEvent.KEYCODE_CHANNEL_DOWN){js("step(-1)");return true;}
   if(kc==KeyEvent.KEYCODE_MENU||kc==KeyEvent.KEYCODE_SETTINGS){js("if(window.GLS_SETTINGS)GLS_SETTINGS.toggle()");return true;}
  }
  return super.dispatchKeyEvent(e);
 }

 Updates updates; BandStore bandStore;
 public void onCreate(Bundle b){
  super.onCreate(b);
  detectHardwareProfile();
  updates=new Updates(this);updates.check(false);
  bandStore=new BandStore(this);bandStore.syncRemoteDbAsync(false);
  am=(AudioManager)getSystemService(AUDIO_SERVICE);
  w=new WebView(this);setContentView(w);
  w.setBackgroundColor(0xff101218);
  WebSettings ws=w.getSettings();
  ws.setJavaScriptEnabled(true);
  ws.setDomStorageEnabled(true);
  ws.setDatabaseEnabled(true);
  ws.setAllowFileAccess(true);
  ws.setMediaPlaybackRequiresUserGesture(false);
  ws.setUseWideViewPort(true);
  ws.setLoadWithOverviewMode(true);
  w.setFocusable(true);
  w.setFocusableInTouchMode(true);
  w.requestFocus();
  w.setWebChromeClient(new WebChromeClient());
  w.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}});
  w.addJavascriptInterface(new Player(),"Native");
  w.loadUrl("file:///android_asset/index.html");
 }

 public void onBackPressed(){
  if(w!=null)js("if(window.handleBack)handleBack();else if(full)showList();else if(window.Native&&Native.minimize)Native.minimize();");
  else moveTaskToBack(true);
 }

 protected void onDestroy(){release();am.abandonAudioFocus(focus);h.removeCallbacksAndMessages(null);w.destroy();w=null;super.onDestroy();}
}
