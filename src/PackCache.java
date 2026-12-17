package hu.giraffeland.livestage.preview;

import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class PackCache {
 final Main activity;
 final File cacheRoot;
 final Handler mainHandler = new Handler(Looper.getMainLooper());
 final ExecutorService pool = Executors.newFixedThreadPool(3);
 volatile int lastLimitMb = 100;

 PackCache(Main activity) {
  this.activity = activity;
  this.cacheRoot = new File(activity.getFilesDir(), "pack_cache");
  if (!this.cacheRoot.exists()) this.cacheRoot.mkdirs();
 }

 static boolean isSafeRelPath(String rel) {
  if (rel == null || rel.isEmpty() || rel.startsWith("/") || rel.contains("..") || rel.contains("\\")) return false;
  return rel.equals("bands-index.json") || rel.startsWith("bands/") || rel.startsWith("instruments/");
 }

 File fileFor(String rel) {
  if (!isSafeRelPath(rel)) return null;
  return new File(cacheRoot, rel);
 }

 public String getCachedText(String rel) {
  File f = fileFor(rel);
  if (f == null || !f.exists() || f.length() == 0) return "";
  f.setLastModified(System.currentTimeMillis());
  return BandStore.readUtf8(f, 2 * 1024 * 1024);
 }

 public String getCachedFileUri(String rel) {
  File f = fileFor(rel);
  if (f == null || !f.exists() || f.length() == 0) return "";
  f.setLastModified(System.currentTimeMillis());
  return f.toURI().toString();
 }

 public void downloadAsync(final int reqId, final String rel, final String baseUrl, final int limitMb, final boolean asText) {
  lastLimitMb = Math.max(20, limitMb);
  if (!isSafeRelPath(rel)) {
   resolveJs(reqId, "");
   return;
  }
  pool.execute(() -> {
   String out = "";
   try {
    File f = fileFor(rel);
    if (f != null) {
     boolean refreshIndex = "bands-index.json".equals(rel);
     if (!f.exists() || f.length() == 0 || refreshIndex) {
      byte[] data = downloadBytes(baseUrl + rel);
      if (data != null && data.length > 0) {
       File parent = f.getParentFile();
       if (parent != null && !parent.exists()) parent.mkdirs();
       File tmp = new File(f.getPath() + ".tmp");
       try (FileOutputStream fos = new FileOutputStream(tmp)) {
        fos.write(data);
       }
       if (!tmp.renameTo(f)) {
        try (FileOutputStream fos = new FileOutputStream(f)) {
         fos.write(data);
        }
        tmp.delete();
       }
       enforceLruLimit(lastLimitMb * 1024L * 1024L, f);
      }
     }
     if (f.exists() && f.length() > 0) {
      f.setLastModified(System.currentTimeMillis());
      out = asText ? BandStore.readUtf8(f, 2 * 1024 * 1024) : f.toURI().toString();
     }
    }
   } catch (Exception ignored) {
    File f = fileFor(rel);
    if (f != null && f.exists() && f.length() > 0) {
     out = asText ? BandStore.readUtf8(f, 2 * 1024 * 1024) : f.toURI().toString();
    }
   }
   resolveJs(reqId, out);
  });
 }

 void resolveJs(final int reqId, final String val) {
  mainHandler.post(() -> {
   if (!activity.isDestroyed() && !activity.isFinishing()) {
    activity.js("if(window.GLS_PACKS&&GLS_PACKS._resolveNative)GLS_PACKS._resolveNative(" + reqId + "," + JSONObject.quote(val == null ? "" : val) + ")");
   }
  });
 }

 static byte[] downloadBytes(String urlStr) throws IOException {
  HttpURLConnection c = (HttpURLConnection) new URL(urlStr).openConnection();
  c.setConnectTimeout(6000);
  c.setReadTimeout(10000);
  c.setRequestProperty("User-Agent", BandStore.UA);
  try {
   if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
   ByteArrayOutputStream bos = new ByteArrayOutputStream();
   try (InputStream in = c.getInputStream()) {
    byte[] buf = new byte[8192];
    int n, tot = 0;
    while ((n = in.read(buf)) != -1) {
     tot += n;
     if (tot > 4 * 1024 * 1024) throw new IOException("Too large");
     bos.write(buf, 0, n);
    }
   }
   return bos.toByteArray();
  } finally {
   c.disconnect();
  }
 }

 synchronized void enforceLruLimit(long limitBytes, File protectFile) {
  File bandsDir = new File(cacheRoot, "bands");
  if (!bandsDir.exists()) return;
  long total = dirBytes(cacheRoot);
  if (total <= limitBytes) return;

  File[] dirs = bandsDir.listFiles();
  if (dirs == null) return;
  Arrays.sort(dirs, Comparator.comparingLong(PackCache::dirLastModified));
  for (File d : dirs) {
   if (total <= (long) (limitBytes * 0.88)) break;
   if (protectFile != null && protectFile.getAbsolutePath().startsWith(d.getAbsolutePath() + File.separator)) continue;
   long freed = dirBytes(d);
   deleteTree(d);
   total -= freed;
  }
 }

 static long dirLastModified(File d) {
  long latest = d.lastModified();
  File[] kids = d.listFiles();
  if (kids != null) {
   for (File k : kids) {
    long m = k.isDirectory() ? dirLastModified(k) : k.lastModified();
    if (m > latest) latest = m;
   }
  }
  return latest;
 }

 static long dirBytes(File d) {
  if (!d.exists()) return 0;
  if (d.isFile()) return d.length();
  long sum = 0;
  File[] kids = d.listFiles();
  if (kids != null) {
   for (File k : kids) sum += dirBytes(k);
  }
  return sum;
 }

 static void deleteTree(File f) {
  File[] kids = f.listFiles();
  if (kids != null) {
   for (File k : kids) deleteTree(k);
  }
  f.delete();
 }

 public String getStatsJson() {
  try {
   File bandsDir = new File(cacheRoot, "bands");
   File[] dirs = bandsDir.exists() ? bandsDir.listFiles() : null;
   int bandCount = dirs == null ? 0 : dirs.length;
   long bytes = dirBytes(cacheRoot);
   return new JSONObject().put("cachedBands", bandCount).put("bytes", bytes).put("limitMb", lastLimitMb).toString();
  } catch (Exception e) {
   return "{}";
  }
 }

 public void clear() {
  deleteTree(cacheRoot);
  cacheRoot.mkdirs();
 }
}
