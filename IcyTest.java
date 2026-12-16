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
  System.out.println("ICY OK");
 }
}
