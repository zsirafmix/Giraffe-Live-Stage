package hu.giraffeland.livestage.preview;

import java.io.*;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;

/**
 * Lightweight pure-JDK ID3v2 (v2.3/v2.4) and ID3v1 tag reader for local audio files.
 */
final class Id3 {
 static final class Meta {
  String artist = "";
  String title = "";
  String year = "";
 }

 static Meta readStream(InputStream in) {
  Meta m = new Meta();
  if (in == null) return m;
  try {
   readHeader(in, m);
  } catch (Exception ignored) {}
  return m;
 }

 static void readHeader(InputStream raw, Meta m) throws IOException {
  byte[] hdr = new byte[10];
  if (!readExact(raw, hdr, 10)) return;
  if (hdr[0] == 'I' && hdr[1] == 'D' && hdr[2] == '3') {
   int ver = hdr[3] & 0xff;
   int flags = hdr[5] & 0xff;
   int size = ((hdr[6] & 0x7f) << 21) | ((hdr[7] & 0x7f) << 14) | ((hdr[8] & 0x7f) << 7) | (hdr[9] & 0x7f);
   if (size <= 0 || size > 2097152) return;
   byte[] tag = new byte[size];
   int n = readUpTo(raw, tag);
   int pos = 0;
   if ((flags & 0x40) != 0 && n >= 4) {
    int ext = ver >= 4 ? syncSafe(tag, 0) : bigEndian(tag, 0);
    pos += Math.max(4, ext);
   }
   while (pos + 10 <= n) {
    if (tag[pos] == 0) break;
    String id = new String(tag, pos, 4, StandardCharsets.ISO_8859_1);
    int fsize = ver >= 4 ? syncSafe(tag, pos + 4) : bigEndian(tag, pos + 4);
    pos += 10;
    if (fsize <= 0 || pos + fsize > n) break;
    if ("TPE1".equals(id) || "TIT2".equals(id) || "TYER".equals(id) || "TDRC".equals(id)) {
     String val = decodeText(tag, pos, fsize);
     if ("TPE1".equals(id) && m.artist.isEmpty()) m.artist = val;
     else if ("TIT2".equals(id) && m.title.isEmpty()) m.title = val;
     else if (("TYER".equals(id) || "TDRC".equals(id)) && m.year.isEmpty()) {
      if (val.length() >= 4) m.year = val.substring(0, 4);
     }
    }
    pos += fsize;
   }
  } else {
   ByteArrayOutputStream tail = new ByteArrayOutputStream();
   tail.write(hdr);
   byte[] buf = new byte[8192];
   int total = 10, r;
   while (total < 131072 && (r = raw.read(buf)) != -1) {
    tail.write(buf, 0, r);
    total += r;
   }
   byte[] all = tail.toByteArray();
   if (all.length >= 128 && all[all.length - 128] == 'T' && all[all.length - 127] == 'A' && all[all.length - 126] == 'G') {
    int base = all.length - 128;
    m.title = cleanLatin(all, base + 3, 30);
    m.artist = cleanLatin(all, base + 33, 30);
    m.year = cleanLatin(all, base + 93, 4);
   }
  }
 }

 static String cleanLatin(byte[] b, int off, int len) {
  int end = off + len;
  while (end > off && (b[end - 1] == 0 || b[end - 1] == ' ')) end--;
  return new String(b, off, end - off, StandardCharsets.ISO_8859_1).trim();
 }

 static String decodeText(byte[] b, int off, int len) {
  if (len <= 1) return "";
  int enc = b[off] & 0xff;
  int start = off + 1, count = len - 1;
  Charset cs = StandardCharsets.ISO_8859_1;
  if (enc == 1) cs = Charset.forName("UTF-16");
  else if (enc == 2) cs = StandardCharsets.UTF_16BE;
  else if (enc == 3) cs = StandardCharsets.UTF_8;
  String s = new String(b, start, count, cs);
  int nul = s.indexOf('\0');
  if (nul >= 0) s = s.substring(0, nul);
  return s.trim();
 }

 static int syncSafe(byte[] b, int off) {
  return ((b[off] & 0x7f) << 21) | ((b[off + 1] & 0x7f) << 14) | ((b[off + 2] & 0x7f) << 7) | (b[off + 3] & 0x7f);
 }

 static int bigEndian(byte[] b, int off) {
  return ((b[off] & 0xff) << 24) | ((b[off + 1] & 0xff) << 16) | ((b[off + 2] & 0xff) << 8) | (b[off + 3] & 0xff);
 }

 static boolean readExact(InputStream in, byte[] out, int len) throws IOException {
  int off = 0;
  while (off < len) {
   int n = in.read(out, off, len - off);
   if (n < 0) return false;
   off += n;
  }
  return true;
 }

 static int readUpTo(InputStream in, byte[] out) throws IOException {
  int off = 0;
  while (off < out.length) {
   int n = in.read(out, off, out.length - off);
   if (n < 0) break;
   off += n;
  }
  return off;
 }
}
