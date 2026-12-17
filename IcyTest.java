package hu.giraffeland.livestage.preview;
import java.io.*;
public class IcyTest {
 public static void main(String[] args)throws Exception{
  for(String enc:new String[]{"UTF-8","windows-1250"}){
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();
   bytes.write(new byte[9]);bytes.write(4);
   bytes.write(java.util.Arrays.copyOf("StreamTitle='Őrült – Rock'n'roll';".getBytes(enc),64));
   if(!"Őrült – Rock'n'roll".equals(Icy.read(new ByteArrayInputStream(bytes.toByteArray()),4)))throw new AssertionError(enc);
  }
  ByteArrayOutputStream multi=new ByteArrayOutputStream();
  multi.write(new byte[4]);multi.write(2);
  multi.write(java.util.Arrays.copyOf("StreamTitle='';".getBytes("UTF-8"),32));
  multi.write(new byte[4]);multi.write(4);
  multi.write(java.util.Arrays.copyOf("StreamTitle='Tankcsapda - Egyszerű dal';".getBytes("UTF-8"),64));
  if(!"Tankcsapda - Egyszerű dal".equals(Icy.read(new ByteArrayInputStream(multi.toByteArray()),4)))throw new AssertionError("empty skip");
  String ice="{\"icestats\":{\"source\":[{\"listenurl\":\"http://x/other.mp3\",\"title\":\"Wrong\"},{\"listenurl\":\"http://x/rock.mp3\",\"artist\":\"Omega\",\"title\":\"Gyöngyhajú lány\"}]}}";
  if(!"Omega - Gyöngyhajú lány".equals(Icy.parseIcecastJson(ice,"/rock.mp3")))throw new AssertionError("icecast");
  System.out.println("ICY OK");
 }
}
