package hu.giraffeland.livestage.preview;
import java.nio.file.*;
public class ReleaseTest{
 public static void main(String[] args)throws Exception{
   String a="1234567890123456789",b="9876543210987654321";
   String listing="[[\""+a+"\",[\""+Release.FOLDER+"\"],\"Giraffe-Live-Stage-0.1.4.apk\"],[\""+b+"\",[\""+Release.FOLDER+"\"],\"Giraffe-Live-Stage-0.1.10.apk\"]]";
   String escaped=listing.replace("[","\\x5b").replace("]","\\x5d").replace("\"","\\x22");
   if(!Release.latest(escaped,"0.1.3").id.equals(b)||Release.latest(listing,"0.1.10")!=null)throw new AssertionError();
   String html="<div data-id=\""+a+"\">Giraffe-Live-Stage-0.2.0.apk</div>";
   if(!Release.latest(html,"0.1.3").id.equals(a)||Release.latest(html.replace(".apk",".zip"),"0.1.3")!=null)throw new AssertionError();
   if(args.length>0){
    String real=new String(Files.readAllBytes(Paths.get(args[0])),"UTF-8");
    System.out.println("Drive listing contains upgrade: "+(Release.latest(real,"0.1.3")!=null));
   }
   System.out.println("Release tests OK");
 }
}
