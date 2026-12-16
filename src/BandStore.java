package hu.giraffeland.livestage.preview;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

/**
 * Manages GitHub-updatable band database cache and rate-limited MusicBrainz / Wikidata
 * runtime lookups with offline persistence.
 */
final class BandStore {
 static final String REMOTE_DB_URL = "https://raw.githubusercontent.com/zsirafmix/Giraffe-Live-Stage/main/data/bands.json";
 static final String UA = "GiraffeLiveStage/0.2.0 ( https://github.com/zsirafmix/Giraffe-Live-Stage )";
 static long lastMbRequestMs = 0L;

 final Main activity;

 BandStore(Main a) {
  activity = a;
 }

 File dbFile() {
  return new File(activity.getFilesDir(), "bands_remote.json");
 }

 File etagFile() {
  return new File(activity.getFilesDir(), "bands_remote.etag");
 }

 File lookupCacheFile() {
  return new File(activity.getFilesDir(), "artist_lookups.json");
 }

 String readCachedRemoteDb() {
  return readUtf8(dbFile(), 16 * 1024 * 1024);
 }

 String readLookupCache() {
  String s = readUtf8(lookupCacheFile(), 2 * 1024 * 1024);
  return s.isEmpty() ? "{}" : s;
 }

 void syncRemoteDbAsync(boolean manual) {
  new Thread(() -> {
   try {
    HttpURLConnection c = (HttpURLConnection) new URL(REMOTE_DB_URL).openConnection();
    c.setConnectTimeout(7000);
    c.setReadTimeout(20000);
    c.setRequestProperty("User-Agent", UA);
    String etag = readUtf8(etagFile(), 512).trim();
    if (!etag.isEmpty() && dbFile().exists()) {
     c.setRequestProperty("If-None-Match", etag);
    }
    try {
     int code = c.getResponseCode();
     if (code == 304) {
      if (manual) postJs("bandDbStatus('up-to-date')");
      return;
     }
     if (code != 200) throw new IOException("HTTP " + code);
     ByteArrayOutputStream out = new ByteArrayOutputStream();
     try (InputStream in = c.getInputStream()) {
      byte[] buf = new byte[16384];
      int n, total = 0;
      while ((n = in.read(buf)) != -1) {
       total += n;
       if (total > 16 * 1024 * 1024) throw new IOException("Too large");
       out.write(buf, 0, n);
      }
     }
     String json = out.toString("UTF-8");
     JSONObject parsed = new JSONObject(json);
     if (!parsed.has("artists")) throw new IOException("Invalid schema");
     writeUtf8(dbFile(), json);
     String newEtag = c.getHeaderField("ETag");
     if (newEtag != null && !newEtag.trim().isEmpty()) {
      writeUtf8(etagFile(), newEtag.trim());
     }
     postJs("bandDbLoaded(" + json + ")");
    } finally {
     c.disconnect();
    }
   } catch (Exception ignored) {
    if (manual) postJs("bandDbStatus('offline')");
   }
  }, "BandDbSync").start();
 }

 void lookupArtistAsync(String artistName) {
  if (artistName == null || artistName.trim().isEmpty()) return;
  final String queryName = artistName.trim();
  new Thread(() -> {
   try {
    JSONObject cache = new JSONObject(readLookupCache());
    String key = queryName.toLowerCase();
    if (cache.has(key)) {
     postJs("artistResolved(" + JSONObject.quote(key) + "," + cache.getJSONObject(key).toString() + ")");
     return;
    }
    JSONObject resolved = queryMusicBrainz(queryName);
    if (resolved == null) resolved = queryWikidata(queryName);
    if (resolved != null) {
     cache.put(key, resolved);
     // Keep cache bounded
     if (cache.length() > 400) {
      JSONArray names = cache.names();
      if (names != null && names.length() > 0) cache.remove(names.getString(0));
     }
     writeUtf8(lookupCacheFile(), cache.toString());
     postJs("artistResolved(" + JSONObject.quote(key) + "," + resolved.toString() + ")");
    }
   } catch (Exception ignored) {}
  }, "ArtistLookup").start();
 }

 static synchronized void respectMbRateLimit() {
  long now = System.currentTimeMillis();
  long wait = 1250L - (now - lastMbRequestMs);
  if (wait > 0) {
   try { Thread.sleep(wait); } catch (InterruptedException ignored) {}
  }
  lastMbRequestMs = System.currentTimeMillis();
 }

 static JSONObject queryMusicBrainz(String name) {
  try {
   respectMbRateLimit();
   String q = URLEncoder.encode("artist:\"" + name + "\"", "UTF-8");
   String sr = getText("https://musicbrainz.org/ws/2/artist/?query=" + q + "&fmt=json&limit=1");
   JSONObject sjson = new JSONObject(sr);
   JSONArray arr = sjson.optJSONArray("artists");
   if (arr == null || arr.length() == 0) return null;
   JSONObject top = arr.getJSONObject(0);
   if (top.optInt("score", 0) < 85) return null;
   String mbid = top.getString("id");

   respectMbRateLimit();
   String dr = getText("https://musicbrainz.org/ws/2/artist/" + mbid + "?inc=artist-rels+aliases+genres&fmt=json");
   JSONObject d = new JSONObject(dr);

   JSONObject out = new JSONObject();
   out.put("n", d.optString("name", name));
   out.put("c", d.optString("country", ""));
   out.put("t", "Person".equalsIgnoreCase(d.optString("type")) ? "person" : "group");
   JSONArray genres = new JSONArray();
   JSONArray dgenres = d.optJSONArray("genres");
   if (dgenres != null) {
    for (int i = 0; i < Math.min(5, dgenres.length()); i++) {
     genres.put(dgenres.getJSONObject(i).optString("name"));
    }
   }
   out.put("g", genres);

   JSONArray members = new JSONArray();
   JSONArray rels = d.optJSONArray("relations");
   if (rels != null) {
    for (int i = 0; i < rels.length() && members.length() < 20; i++) {
     JSONObject rel = rels.getJSONObject(i);
     if (!"member of band".equals(rel.optString("type"))) continue;
     JSONObject art = rel.optJSONObject("artist");
     if (art == null) continue;
     JSONObject m = new JSONObject();
     m.put("n", art.optString("name"));
     JSONArray attrs = rel.optJSONArray("attributes");
     JSONArray insts = new JSONArray();
     if (attrs != null) {
      for (int j = 0; j < attrs.length() && insts.length() < 5; j++) {
       insts.put(attrs.getString(j));
      }
     }
     m.put("i", insts);
     String b = rel.optString("begin", "");
     String e = rel.optString("end", "");
     if (b.length() >= 4) m.put("b", Integer.parseInt(b.substring(0, 4)));
     if (e.length() >= 4) m.put("e", Integer.parseInt(e.substring(0, 4)));
     members.put(m);
    }
   }
   if (members.length() > 0) out.put("m", members);
   JSONArray src = new JSONArray();
   src.put("musicbrainz");
   out.put("src", src);
   out.put("rel", members.length() > 0 ? 0.92 : 0.78);
   JSONObject ids = new JSONObject();
   ids.put("mb", mbid);
   out.put("id", ids);
   return out;
  } catch (Exception ignored) {
   return null;
  }
 }

 static JSONObject queryWikidata(String name) {
  try {
   String q = URLEncoder.encode(name, "UTF-8");
   String r = getText("https://www.wikidata.org/w/api.php?action=wbsearchentities&search=" + q + "&language=hu&format=json&limit=1");
   JSONObject j = new JSONObject(r);
   JSONArray arr = j.optJSONArray("search");
   if (arr == null || arr.length() == 0) return null;
   JSONObject hit = arr.getJSONObject(0);
   String desc = hit.optString("description", "").toLowerCase();
   if (!desc.contains("band") && !desc.contains("együttes") && !desc.contains("singer") && !desc.contains("musician") && !desc.contains("zenekar")) {
    return null;
   }
   JSONObject out = new JSONObject();
   out.put("n", hit.optString("label", name));
   out.put("c", "");
   out.put("t", (desc.contains("band") || desc.contains("együttes") || desc.contains("zenekar")) ? "group" : "person");
   out.put("g", new JSONArray());
   JSONArray src = new JSONArray();
   src.put("wikidata");
   out.put("src", src);
   out.put("rel", 0.65);
   JSONObject ids = new JSONObject();
   ids.put("wd", hit.optString("id"));
   out.put("id", ids);
   return out;
  } catch (Exception ignored) {
   return null;
  }
 }

 static String getText(String url) throws IOException {
  HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
  c.setConnectTimeout(6000);
  c.setReadTimeout(8000);
  c.setRequestProperty("User-Agent", UA);
  c.setRequestProperty("Accept", "application/json");
  try {
   if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
   ByteArrayOutputStream out = new ByteArrayOutputStream();
   try (InputStream in = c.getInputStream()) {
    byte[] buf = new byte[8192];
    int n, total = 0;
    while ((n = in.read(buf)) != -1) {
     total += n;
     if (total > 2 * 1024 * 1024) throw new IOException("Too large");
     out.write(buf, 0, n);
    }
   }
   return out.toString("UTF-8");
  } finally {
   c.disconnect();
  }
 }

 void postJs(String expr) {
  activity.runOnUiThread(() -> {
   if (!activity.isDestroyed() && !activity.isFinishing()) activity.js(expr);
  });
 }

 static String readUtf8(File f, int maxBytes) {
  if (!f.exists() || f.length() > maxBytes) return "";
  try (FileInputStream in = new FileInputStream(f)) {
   byte[] b = new byte[(int) f.length()];
   int off = 0;
   while (off < b.length) {
    int n = in.read(b, off, b.length - off);
    if (n < 0) break;
    off += n;
   }
   return new String(b, 0, off, StandardCharsets.UTF_8);
  } catch (Exception ignored) {
   return "";
  }
 }

 static void writeUtf8(File f, String content) {
  try (FileOutputStream out = new FileOutputStream(f)) {
   out.write(content.getBytes(StandardCharsets.UTF_8));
  } catch (Exception ignored) {}
 }
}
