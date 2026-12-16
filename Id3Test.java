package hu.giraffeland.livestage.preview;

import java.io.*;
import java.nio.charset.StandardCharsets;

public class Id3Test {
 static byte[] frame(String id, byte enc, byte[] text) {
  ByteArrayOutputStream out = new ByteArrayOutputStream();
  out.write(id.getBytes(StandardCharsets.ISO_8859_1), 0, 4);
  int len = 1 + text.length;
  out.write((len >> 24) & 0xff);
  out.write((len >> 16) & 0xff);
  out.write((len >> 8) & 0xff);
  out.write(len & 0xff);
  out.write(0);
  out.write(0);
  out.write(enc);
  out.write(text, 0, text.length);
  return out.toByteArray();
 }

 public static void main(String[] args) throws Exception {
  ByteArrayOutputStream frames = new ByteArrayOutputStream();
  frames.write(frame("TPE1", (byte) 3, "Tankcsapda".getBytes(StandardCharsets.UTF_8)));
  frames.write(frame("TIT2", (byte) 3, "Mennyország tourist".getBytes(StandardCharsets.UTF_8)));
  frames.write(frame("TYER", (byte) 0, "1999".getBytes(StandardCharsets.ISO_8859_1)));
  byte[] payload = frames.toByteArray();

  ByteArrayOutputStream file = new ByteArrayOutputStream();
  file.write("ID3".getBytes(StandardCharsets.ISO_8859_1));
  file.write(3); // v2.3
  file.write(0);
  file.write(0);
  int sz = payload.length;
  file.write((sz >> 21) & 0x7f);
  file.write((sz >> 14) & 0x7f);
  file.write((sz >> 7) & 0x7f);
  file.write(sz & 0x7f);
  file.write(payload);

  Id3.Meta m = new Id3.Meta();
  Id3.readHeader(new ByteArrayInputStream(file.toByteArray()), m);
  if (!"Tankcsapda".equals(m.artist) || !"Mennyország tourist".equals(m.title) || !"1999".equals(m.year)) {
   throw new AssertionError("ID3v2 mismatch: " + m.artist + " / " + m.title + " / " + m.year);
  }
  System.out.println("ID3 OK");
 }
}
