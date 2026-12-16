package hu.giraffeland.livestage.preview;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.regex.*;

final class Icy {
 static final Pattern TITLE=Pattern.compile("StreamTitle=['\"](.*?)['\"](?:;|$)",Pattern.CASE_INSENSITIVE);
 static String read(InputStream source,int interval) throws IOException {
   DataInputStream in=new DataInputStream(source);
   if(interval<=0||interval>262144)return "";
   byte[] audio=new byte[interval];
   for(int i=0;i<3;i++){
     in.readFully(audio);
     int n=in.readUnsignedByte()*16;
     if(n==0)continue;
     byte[] data=new byte[n];
     in.readFully(data);
     String meta=new String(data,StandardCharsets.UTF_8);
     if(meta.indexOf(0xfffd)>=0)meta=new String(data,"windows-1250");
     Matcher m=TITLE.matcher(meta.trim());
     if(m.find())return m.group(1).trim();
   }
   return "";
 }
 static String fetch(String url)throws IOException {
   HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
   try{
     c.setConnectTimeout(5000);c.setReadTimeout(6000);
     c.setRequestProperty("Icy-MetaData","1");
     c.setRequestProperty("Accept-Encoding","identity");
     c.setUseCaches(false);
     if(c.getResponseCode()!=200)return "";
     int interval=c.getHeaderFieldInt("icy-metaint",0);
     if(interval<=0)return "";
     try(InputStream stream=c.getInputStream()){return read(stream,interval);}
   }finally{c.disconnect();}
 }
}
