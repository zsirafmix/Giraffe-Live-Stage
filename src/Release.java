package hu.giraffeland.livestage.preview;
import java.util.regex.*;
final class Release {
 static final String FOLDER="1KrjDb_JHh0TMeqa_91IJ4MFf9-EF9jJM";
 static final String URL="https://drive.google.com/drive/folders/"+FOLDER;
 static final String NAME="Giraffe-Live-Stage-([0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6})\\.apk";
 static final String ID="([A-Za-z0-9_-]{18,100})";
 static final Pattern[] patterns={
   Pattern.compile("\\[\""+ID+"\",\\s*\\[[^\\]]{0,180}\\],\\s*\""+NAME+"\"",2),
   Pattern.compile("(?:data-id=\"|id=\"entry-|/file/d/)"+ID+"(?:(?!data-id=|id=\"entry-|/file/d/).){0,6000}?"+NAME,34)
 };
 final String id,version;
 Release(String i,String v){id=i;version=v;}
 static int compare(String a,String b){
   String[] x=a.split("\\."),y=b.split("\\.");
   for(int i=0;i<3;i++){int d=Integer.parseInt(x[i])-Integer.parseInt(y[i]);if(d!=0)return d;}
   return 0;
 }
 static Release latest(String html,String installed){
   String data=html.replace("\\x22","\"").replace("\\x5b","[").replace("\\x5d","]").replace("\\x2c",",").replace("\\x2d","-").replace("\\x2e",".");
   Release best=null;
   for(Pattern pattern:patterns){
     Matcher m=pattern.matcher(data);
     while(m.find())if(compare(m.group(2),best==null?installed:best.version)>0)best=new Release(m.group(1),m.group(2));
   }
   return best;
 }
}
