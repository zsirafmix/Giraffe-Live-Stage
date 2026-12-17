package hu.giraffeland.livestage.preview;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.regex.*;

final class Icy {
 static final Pattern TITLE=Pattern.compile("StreamTitle=['\"](.*?)['\"](?:;|$)",Pattern.CASE_INSENSITIVE);
 static final Pattern JSON_TITLE=Pattern.compile("\"title\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
 static final Pattern JSON_ARTIST=Pattern.compile("\"artist\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
 static final Pattern SHOUT7=Pattern.compile("<body>(.*?)</body>",Pattern.CASE_INSENSITIVE|Pattern.DOTALL);
 static final String UA="VLC/3.0.18 LibVLC/3.0.18";

 static String read(InputStream source,int interval) throws IOException {
   DataInputStream in=new DataInputStream(source);
   if(interval<=0||interval>262144)return "";
   byte[] audio=new byte[interval];
   for(int i=0;i<5;i++){
     in.readFully(audio);
     int n=in.readUnsignedByte()*16;
     if(n==0)continue;
     byte[] data=new byte[n];
     in.readFully(data);
     String meta=new String(data,StandardCharsets.UTF_8);
     if(meta.indexOf(0xfffd)>=0)meta=new String(data,"windows-1250");
     Matcher m=TITLE.matcher(meta.replace("\0","").trim());
     if(m.find()){
       String val=m.group(1).trim();
       if(!val.isEmpty())return val;
     }
   }
   return "";
 }

 private static String unescapeJson(String s){
   if(s==null||s.indexOf('\\')<0)return s==null?"":s;
   StringBuilder sb=new StringBuilder(s.length());
   for(int i=0;i<s.length();i++){
     char ch=s.charAt(i);
     if(ch=='\\'&&i+1<s.length()){
       char nx=s.charAt(++i);
       if(nx=='u'&&i+4<s.length()){
         try{sb.append((char)Integer.parseInt(s.substring(i+1,i+5),16));i+=4;continue;}catch(Exception ignored){}
       }
       sb.append(nx=='n'?' ':nx=='r'?' ':nx=='t'?' ':nx);
     }else sb.append(ch);
   }
   return sb.toString();
 }

 private static String extractField(String block,Pattern p){
   Matcher m=p.matcher(block);
   return m.find()?unescapeJson(m.group(1)).trim():"";
 }

 static String parseIcecastJson(String json,String mount){
   if(json==null||json.isEmpty())return "";
   int start=0;
   if(mount!=null&&!mount.isEmpty()){
     int idx=json.indexOf(mount+"\"");
     if(idx<0)idx=json.indexOf(mount);
     if(idx>=0){
       int open=json.lastIndexOf('{',idx);
       int close=json.indexOf('}',idx);
       if(open>=0&&close>open){
         String block=json.substring(open,close+1);
         String t=extractField(block,JSON_TITLE);
         String a=extractField(block,JSON_ARTIST);
         if(!a.isEmpty()&&!t.isEmpty()&&!t.toLowerCase().contains(a.toLowerCase()))return a+" - "+t;
         if(!t.isEmpty())return t;
       }
     }
   }
   String t=extractField(json.substring(start),JSON_TITLE);
   String a=extractField(json.substring(start),JSON_ARTIST);
   if(!a.isEmpty()&&!t.isEmpty()&&!t.toLowerCase().contains(a.toLowerCase()))return a+" - "+t;
   return t;
 }

 private static HttpURLConnection openFollowingRedirects(String url)throws IOException {
   URL curr=new URL(url);
   for(int hop=0;hop<5;hop++){
     HttpURLConnection c=(HttpURLConnection)curr.openConnection();
     c.setInstanceFollowRedirects(false);
     c.setConnectTimeout(6000);c.setReadTimeout(14000);
     c.setRequestProperty("User-Agent",UA);
     c.setRequestProperty("Icy-MetaData","1");
     c.setRequestProperty("Accept","*/*");
     c.setRequestProperty("Accept-Encoding","identity");
     c.setUseCaches(false);
     int code=c.getResponseCode();
     if(code==301||code==302||code==303||code==307||code==308){
       String loc=c.getHeaderField("Location");
       c.disconnect();
       if(loc==null||loc.isEmpty())throw new IOException("Empty redirect");
       curr=new URL(curr,loc);
       continue;
     }
     return c;
   }
   throw new IOException("Too many redirects");
 }

 private static String readTextUrl(URL u,String ua){
   HttpURLConnection c=null;
   try{
     c=(HttpURLConnection)u.openConnection();
     c.setConnectTimeout(3000);c.setReadTimeout(4000);
     c.setRequestProperty("User-Agent",ua);
     if(c.getResponseCode()!=200)return "";
     StringBuilder sb=new StringBuilder();
     try(BufferedReader br=new BufferedReader(new InputStreamReader(c.getInputStream(),StandardCharsets.UTF_8))){
       String line;while((line=br.readLine())!=null&&sb.length()<131072)sb.append(line).append('\n');
     }
     return sb.toString();
   }catch(Exception ignored){return "";}
   finally{if(c!=null)c.disconnect();}
 }

 private static String fetchStatusFallback(URL streamUrl){
   try{
     String json=readTextUrl(new URL(streamUrl.getProtocol(),streamUrl.getHost(),streamUrl.getPort(),"/status-json.xsl"),UA);
     String hit=parseIcecastJson(json,streamUrl.getPath());
     if(!hit.isEmpty())return hit;
     String html=readTextUrl(new URL(streamUrl.getProtocol(),streamUrl.getHost(),streamUrl.getPort(),"/7.html"),"Mozilla/5.0");
     Matcher m=SHOUT7.matcher(html);
     if(m.find()){
       String[] parts=m.group(1).split(",",7);
       if(parts.length==7&&!parts[6].trim().isEmpty())return parts[6].trim();
     }
   }catch(Exception ignored){}
   return "";
 }

 static String fetch(String url)throws IOException {
   HttpURLConnection c=openFollowingRedirects(url);
   try{
     URL finalUrl=c.getURL();
     if(c.getResponseCode()!=200)return fetchStatusFallback(finalUrl);
     int interval=c.getHeaderFieldInt("icy-metaint",0);
     if(interval>0){
       try(InputStream stream=c.getInputStream()){
         String title=read(stream,interval);
         if(!title.isEmpty())return title;
       }catch(EOFException|SocketTimeoutException ignored){}
     }
     return fetchStatusFallback(finalUrl);
   }finally{c.disconnect();}
 }
}
