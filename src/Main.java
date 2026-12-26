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
import java.io.*;
import java.net.*;
import android.view.KeyEvent;
import android.view.View;
import android.widget.Toast;
import org.json.JSONObject;

public class Main extends Activity {
 static final int IMMERSIVE=View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|
  View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|
  View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
 WebView w; MediaPlayer p; Visualizer v;
 volatile int level,bass,mid,high,rms,zcrRate,vocal,speechProbInt=-1;
 volatile double slowPeak=6.0,volGain=1.0,lastRmsRaw=0.0,lastZcrVal=0.0;
 volatile long playStartedAt;
 volatile boolean gotSignal;
 static final int SPEC_N=30;
 final double[] rBuf=new double[SPEC_N],sBuf=new double[SPEC_N],vBuf=new double[SPEC_N],hBuf=new double[SPEC_N],zBuf=new double[SPEC_N];
 final double[] vocMags=new double[128],beatInts=new double[7];
 int specIdx=0,specCount=0,beatIdx=0,beatCount=0;
 double subAvg=0,subPrev=0,speechLk=0;
 long lastBeatMs=0;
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
  speechProbInt=-1;
  slowPeak=6.0;volGain=1.0;lastRmsRaw=0.0;lastZcrVal=0.0;
  specIdx=0;specCount=0;beatIdx=0;beatCount=0;
  subAvg=0;subPrev=0;speechLk=0;lastBeatMs=0;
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
     double pk=Math.max(max,Math.max(4.0,slowPeak*0.99));
     slowPeak=pk;
     double gain=Math.min(12.0,92.0/pk);
     volGain=gain;
     level=Math.min(127,(int)Math.round(max*gain));
     double rmsRaw=b.length>0?Math.sqrt(sq/(double)b.length):0.0;
     lastRmsRaw=rmsRaw*gain;
     rms=Math.min(64,(int)Math.round(lastRmsRaw));
     int z=(b.length>1)?(cross*1000)/(b.length-1):0;
     zcrRate=z;
     lastZcrVal=z;
    }
    public void onFftDataCapture(Visualizer a,byte[] b,int r){
     int n=b.length;
     if(n<8)return;
     double sr=r>0?(r/1000.0):44100.0;
     double binHz=sr/n;
     double gain=volGain;
     double bassMaxHz=Math.max(92.0,binHz*1.1);
     double subPeak=0,subSum=0,mSum=0,hSum=0;
     int subCnt=0,mCnt=0,hCnt=0,vocLen=0;
     for(int k=1;2*k+1<n;k++){
      double freq=k*binHz;
      if(freq>8500.0)break;
      double re=b[2*k],im=b[2*k+1];
      double mag=Math.hypot(re,im);
      if(mag>0.5)gotSignal=true;
      double magEff=Math.max(0.0,mag*gain-0.7);
      if(freq>=32.0&&freq<=bassMaxHz){
       if(magEff>subPeak)subPeak=magEff;
       subSum+=magEff;subCnt++;
      }
      if(freq>=260.0&&freq<=2300.0&&vocLen<vocMags.length){
       vocMags[vocLen++]=magEff;
      }
      if(freq>=450.0&&freq<=2400.0){
       mSum+=Math.min(255.0,55.0*Math.log1p(magEff*1.4));mCnt++;
      }
      if(freq>=3200.0&&freq<=8500.0){
       hSum+=magEff;hCnt++;
      }
     }
     double subE=subCnt>0?((subSum/subCnt)*0.5+subPeak*0.5):0.0;
     java.util.Arrays.sort(vocMags,0,vocLen);
     int topK=Math.min(8,vocLen);
     double vocTopSum=0;
     for(int i=vocLen-topK;i<vocLen;i++)vocTopSum+=vocMags[i];
     double vocE=topK>0?(vocTopSum/topK):0.0;
     double hiE=hCnt>0?(hSum/hCnt):0.0;

     bass=Math.min(100,(int)Math.round(subE*4.2));
     vocal=Math.min(100,(int)Math.round(vocE*5.5));
     mid=mCnt>0?(int)Math.round((mSum/mCnt)*0.65):0;
     high=Math.min(100,(int)Math.round(hiE*8.5));

     long nowMs=SystemClock.uptimeMillis();
     if(subE>4.0&&subE>subAvg*1.45&&subE>subPrev*1.15){
      double gap=(lastBeatMs>0)?((nowMs-lastBeatMs)/1000.0):9.0;
      if(gap>=0.24){
       if(gap>1.0){beatCount=0;beatIdx=0;}
       else{beatInts[beatIdx]=gap;beatIdx=(beatIdx+1)%beatInts.length;if(beatCount<beatInts.length)beatCount++;}
       lastBeatMs=nowMs;
      }
     }
     subPrev=subE;
     subAvg+=(subE-subAvg)*0.18;

     rBuf[specIdx]=lastRmsRaw;
     sBuf[specIdx]=subE;
     vBuf[specIdx]=vocE;
     hBuf[specIdx]=hiE;
     zBuf[specIdx]=lastZcrVal;
     specIdx=(specIdx+1)%SPEC_N;
     if(specCount<SPEC_N)specCount++;

     if(specCount>=12){
      double rMean=0,sMean=0,vMean=0,zMean=0,rMin=1e9,rMax=0;
      for(int i=0;i<specCount;i++){
       double rv=rBuf[i];
       rMean+=rv;sMean+=sBuf[i];vMean+=vBuf[i];zMean+=zBuf[i];
       if(rv<rMin)rMin=rv;
       if(rv>rMax)rMax=rv;
      }
      rMean/=specCount;sMean/=specCount;vMean/=specCount;zMean/=specCount;
      double rVar=0,vVar=0,zVar=0;
      for(int i=0;i<specCount;i++){
       rVar+=(rBuf[i]-rMean)*(rBuf[i]-rMean);
       vVar+=(vBuf[i]-vMean)*(vBuf[i]-vMean);
       zVar+=(zBuf[i]-zMean)*(zBuf[i]-zMean);
      }
      double rMod=Math.sqrt(rVar/specCount)/(rMean+2.0);
      double vMod=Math.sqrt(vVar/specCount)/(vMean+0.5);
      double zRel=Math.sqrt(zVar/specCount)/(zMean+8.0);
      double rMinRatio=rMin/(rMean+1.0);
      double dipRange=(rMax-rMin)/(rMean+1.0);
      double vOverSub=vMean/(sMean+0.8);

      double bStd=99.0;
      if(beatCount>=3){
       double bm=0;
       for(int i=0;i<beatCount;i++)bm+=beatInts[i];
       bm/=beatCount;
       double bv=0;
       for(int i=0;i<beatCount;i++)bv+=(beatInts[i]-bm)*(beatInts[i]-bm);
       bStd=Math.sqrt(bv/beatCount);
      }
      boolean rhythmicKick=beatCount>=3&&bStd<0.065&&sMean>3.5;

      double sp=0;
      if(rMod>0.28)sp+=0.34;else if(rMod>0.16)sp+=0.20;
      if(vMod>0.28)sp+=0.28;else if(vMod>0.18)sp+=0.16;
      if(zRel>0.45)sp+=0.20;
      if(vOverSub>1.8)sp+=0.28;else if(vOverSub>1.15)sp+=0.16;
      if(rMinRatio<0.48&&sMean<5.0)sp+=0.22;
      if(dipRange>0.85&&sMean<5.0)sp+=0.16;
      if(rhythmicKick)sp-=0.48;
      if(sMean>7.5&&rMod<0.28)sp-=0.36;
      if(hiE>3.2&&zMean>130.0&&rMod<0.28)sp-=0.26;
      if(rMod<0.16&&vMod<0.18&&rMinRatio>0.58)sp-=0.34;

      double targetProb=Math.max(0.0,Math.min(1.0,sp));
      double rate=(targetProb<speechLk&&(rhythmicKick||sMean>7.0))?0.32:0.15;
      speechLk+=(targetProb-speechLk)*rate;
      speechProbInt=(int)Math.round(speechLk*100.0);
     }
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
 void pollTitle(MediaPlayer owner,String url){pollTitle(owner,url,0);}
 void pollTitle(MediaPlayer owner,String url,int attempt){
  if(owner!=p||!url.startsWith("http"))return;
  new Thread(()->{
   String value;
   try{value=Icy.fetch(url);}catch(Exception ignored){value="";}
   final String title=value;
   h.post(()->{
    if(owner!=p)return;
    js("songChanged("+JSONObject.quote(url)+","+JSONObject.quote(title)+")");
    refresh=()->pollTitle(owner,url,attempt+1);
    long delay=!title.isEmpty()?18000:(attempt<2?8000:25000);
    h.postDelayed(refresh,delay);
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
  @JavascriptInterface public int speechProb(){return speechProbInt;}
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
  @JavascriptInterface public String getPackAsset(String rel){return packCache!=null?packCache.getCachedText(rel):"";}
  @JavascriptInterface public String getPackFileUri(String rel){return packCache!=null?packCache.getCachedFileUri(rel):"";}
  @JavascriptInterface public void fetchPackAsync(int reqId,String rel,String baseUrl,int limitMb,boolean asText){if(packCache!=null)packCache.downloadAsync(reqId,rel,baseUrl,limitMb,asText);}
  @JavascriptInterface public String getPackCacheStats(){return packCache!=null?packCache.getStatsJson():"{}";}
  @JavascriptInterface public void clearPackCache(){if(packCache!=null)packCache.clear();}
  @JavascriptInterface public String localTime(){return new java.text.SimpleDateFormat("HH:mm:ss",java.util.Locale.US).format(new java.util.Date());}
  @JavascriptInterface public void fetchCover(String artist,String title){
   new Thread(()->{
    String url="";
    try{
     String q=URLEncoder.encode((artist+" "+title).trim(),"UTF-8");
     String json=httpGet("https://itunes.apple.com/search?term="+q+"&entity=song&limit=3");
     if(!json.isEmpty()){
      JSONObject root=new JSONObject(json);
      org.json.JSONArray arr=root.optJSONArray("results");
      if(arr!=null&&arr.length()>0){
       url=arr.getJSONObject(0).optString("artworkUrl100","").replace("100x100bb","300x300bb");
      }
     }
     if(url.isEmpty()){
      String dz=httpGet("https://api.deezer.com/search?q="+q+"&limit=3");
      if(!dz.isEmpty()){
       org.json.JSONArray arr=new JSONObject(dz).optJSONArray("data");
       if(arr!=null&&arr.length()>0){
        JSONObject alb=arr.getJSONObject(0).optJSONObject("album");
        if(alb!=null)url=alb.optString("cover_medium","");
       }
      }
     }
    }catch(Exception ignored){}
    final String out=url;
    h.post(()->js("if(window.GLS_COVER)GLS_COVER.onCoverResult("+JSONObject.quote(artist)+","+JSONObject.quote(title)+","+JSONObject.quote(out)+")"));
   },"CoverFetch").start();
  }
  @JavascriptInterface public void fetchLyrics(String artist,String title){
   new Thread(()->{
    String txt="";
    try{
     String aEnc=URLEncoder.encode(artist,"UTF-8"),tEnc=URLEncoder.encode(title,"UTF-8");
     String j1=httpGet("https://lrclib.net/api/get?artist_name="+aEnc+"&track_name="+tEnc);
     if(!j1.isEmpty()){
      JSONObject o=new JSONObject(j1);
      txt=o.optString("plainLyrics","");
      if(txt.isEmpty())txt=o.optString("syncedLyrics","").replaceAll("\\[\\d+:\\d+(?:\\.\\d+)?\\]\\s*","");
     }
     if(txt.isEmpty()){
      String qEnc=URLEncoder.encode((artist+" "+title).trim(),"UTF-8");
      String j2=httpGet("https://lrclib.net/api/search?q="+qEnc);
      if(j2.startsWith("[")){
       org.json.JSONArray arr=new org.json.JSONArray(j2);
       if(arr.length()>0){
        JSONObject o=arr.getJSONObject(0);
        txt=o.optString("plainLyrics","");
        if(txt.isEmpty())txt=o.optString("syncedLyrics","").replaceAll("\\[\\d+:\\d+(?:\\.\\d+)?\\]\\s*","");
       }
      }
     }
     if(txt.isEmpty()&&!artist.isEmpty()&&!title.isEmpty()){
      String j3=httpGet("https://api.lyrics.ovh/v1/"+aEnc.replace("+","%20")+"/"+tEnc.replace("+","%20"));
      if(!j3.isEmpty())txt=new JSONObject(j3).optString("lyrics","");
     }
    }catch(Exception ignored){}
    final String out=txt;
    h.post(()->js("if(window.GLS_LYRICS)GLS_LYRICS.onLyricsResult("+JSONObject.quote(artist)+","+JSONObject.quote(title)+","+JSONObject.quote(out)+")"));
   },"LyricsFetch").start();
  }
 }
 static String httpGet(String u){
  HttpURLConnection c=null;
  try{
   c=(HttpURLConnection)new URL(u).openConnection();
   c.setConnectTimeout(4500);c.setReadTimeout(6000);
   c.setRequestProperty("User-Agent","Mozilla/5.0");
   if(c.getResponseCode()!=200)return "";
   StringBuilder sb=new StringBuilder();
   try(BufferedReader br=new BufferedReader(new InputStreamReader(c.getInputStream(),"UTF-8"))){
    String l;while((l=br.readLine())!=null&&sb.length()<131072)sb.append(l).append('\n');
   }
   return sb.toString().trim();
  }catch(Exception e){return "";}
  finally{if(c!=null)c.disconnect();}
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

 Updates updates; BandStore bandStore; PackCache packCache;
 public void onCreate(Bundle b){
  super.onCreate(b);
  detectHardwareProfile();
  updates=new Updates(this);updates.check(false);
  bandStore=new BandStore(this);bandStore.syncRemoteDbAsync(false);
  packCache=new PackCache(this);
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

 protected void onDestroy(){release();am.abandonAudioFocus(focus);if(packCache!=null)packCache.pool.shutdownNow();h.removeCallbacksAndMessages(null);w.destroy();w=null;super.onDestroy();}
}
