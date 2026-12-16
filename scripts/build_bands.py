#!/usr/bin/env python3
"""
Builds the verified Giraffe Live Stage band & artist database from Wikidata SPARQL
and MusicBrainz WS2 API. Never invents missing data; caches intermediate responses
under .tools/bands_cache/.

Outputs:
  - data/bands.json
  - assets/bands.js
"""

import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_DIR = os.path.join(ROOT, ".tools", "bands_cache")
MB_CACHE_DIR = os.path.join(CACHE_DIR, "mb")
OUT_JSON = os.path.join(ROOT, "data", "bands.json")
OUT_JS = os.path.join(ROOT, "assets", "bands.js")

UA = "GiraffeLiveStageBuilder/0.2.0 ( mailto:oli.droth@gmail.com )"
SPARQL_URL = "https://query.wikidata.org/sparql"
MB_URL = "https://musicbrainz.org/ws/2"

PRIORITY_BANDS = [
    ("Tankcsapda", "HU"),
    ("Motörhead", "GB"),
    ("Nirvana", "US"),
    ("Metallica", "US"),
    ("AC/DC", "AU"),
    ("Omega", "HU"),
    ("EDDA Művek", "HU"),
    ("Iron Maiden", "GB"),
    ("Rammstein", "DE"),
    ("The White Stripes", "US"),
    ("Ossian", "HU"),
    ("Pokolgép", "HU"),
    ("Republic", "HU"),
    ("LGT", "HU"),
    ("Kispál és a Borz", "HU"),
    ("Quimby", "HU"),
    ("Alvin és a Mókusok", "HU"),
    ("Depresszió", "HU"),
    ("Road", "HU"),
    ("P. Mobil", "HU"),
    ("Bikini", "HU"),
    ("Beatrice", "HU"),
    ("AWS", "HU"),
    ("Halott Pénz", "HU"),
    ("Wellhello", "HU"),
    ("Carson Coma", "HU"),
    ("Bagossy Brothers Company", "HU"),
    ("Ivan & The Parazol", "HU"),
    ("Bohemian Betyars", "HU"),
    ("Aurevoir.", "HU"),
    ("Queen", "GB"),
    ("The Beatles", "GB"),
    ("Pink Floyd", "GB"),
    ("Led Zeppelin", "GB"),
    ("Black Sabbath", "GB"),
    ("Judas Priest", "GB"),
    ("Megadeth", "US"),
    ("Slayer", "US"),
    ("Red Hot Chili Peppers", "US"),
    ("Foo Fighters", "US"),
    ("Green Day", "US"),
    ("Linkin Park", "US"),
    ("System of a Down", "US"),
    ("Nightwish", "FI"),
    ("Sabaton", "SE"),
    ("Depeche Mode", "GB"),
    ("Daft Punk", "FR"),
    ("The Prodigy", "GB"),
    ("Coldplay", "GB"),
    ("Muse", "GB"),
]

DISAMBIG_RE = re.compile(
    r"\s*\((?:együttes|zenekar|band|rock band|musical group|énekes|énekesnő|zenész|rapper|DJ|musician|singer|duo)\)$",
    re.IGNORECASE,
)


def ensure_dirs():
    os.makedirs(CACHE_DIR, exist_ok=True)
    os.makedirs(MB_CACHE_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)


def http_json(url, headers=None, retries=4, delay=0.0):
    hdrs = {"User-Agent": UA, "Accept": "application/json"}
    if headers:
        hdrs.update(headers)
    for attempt in range(retries):
        if delay > 0:
            time.sleep(delay)
        req = urllib.request.Request(url, headers=hdrs)
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt + 1 < retries:
                wait = 2.0 * (attempt + 1)
                print(f"  HTTP {e.code} retry in {wait}s: {url[:80]}", file=sys.stderr)
                time.sleep(wait)
                continue
            raise
        except Exception as e:
            if attempt + 1 < retries:
                time.sleep(2.0 * (attempt + 1))
                continue
            raise


def sparql_cached(cache_name, query):
    path = os.path.join(CACHE_DIR, f"{cache_name}.json")
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    url = f"{SPARQL_URL}?format=json&query={urllib.parse.quote(query)}"
    data = http_json(url, delay=0.4)["results"]["bindings"]
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    return data


def mb_cached(key, path_query):
    safe = re.sub(r"[^A-Za-z0-9_.-]+", "_", key)
    cpath = os.path.join(MB_CACHE_DIR, f"{safe}.json")
    if os.path.exists(cpath):
        with open(cpath, "r", encoding="utf-8") as f:
            return json.load(f)
    url = f"{MB_URL}/{path_query}"
    data = http_json(url, delay=1.25)
    with open(cpath, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    return data


def parse_year(val):
    if not val:
        return None
    m = re.match(r"^(-?\d{4})", str(val))
    if not m:
        return None
    y = int(m.group(1))
    return y if 1900 <= y <= 2030 else None


def clean_name(name):
    return DISAMBIG_RE.sub("", name).strip()


def map_instruments_to_roles(inst_list):
    """Maps raw MusicBrainz/Wikidata instrument & vocal strings to stage role IDs."""
    text = " | ".join(inst_list).lower()
    # Strip bass-guitar / bass-drum phrases before testing for electric/lead guitar
    non_bass_text = re.sub(r"\b(?:bass guitar|electric bass|double bass|upright bass|bass drum)\b", "", text)
    roles = []
    has_lead_vocals = any(
        k in text
        for k in (
            "lead vocals",
            "vocals",
            "singer",
            "vocalist",
            "rapper",
            "spoken vocals",
            "throat singing",
            "énekes",
        )
    ) and "background vocals" not in text.replace("lead vocals", "")
    has_backing = "background vocals" in text or "backing vocals" in text or "choir" in text

    has_guitar = any(
        k in non_bass_text
        for k in (
            "electric guitar",
            "guitar",
            "lead guitar",
            "rhythm guitar",
            "acoustic guitar",
            "classical guitar",
            "steel guitar",
            "slide guitar",
        )
    )
    has_bass = any(k in text for k in ("bass guitar", "electric bass", "double bass", "upright bass", "bass")) and not (
        "bass drum" in text or "bassoon" in text or "bass clarinet" in text
    )

    if has_lead_vocals and has_guitar:
        roles.append("guitar_vocals")
    elif has_lead_vocals and has_bass:
        roles.append("bass_vocals")
    elif has_lead_vocals:
        roles.append("lead_vocals")

    if "acoustic guitar" in non_bass_text or "classical guitar" in non_bass_text:
        roles.append("acoustic_guitar")
    if "rhythm guitar" in non_bass_text:
        roles.append("rhythm_guitar")
    if "lead guitar" in non_bass_text or (has_guitar and "acoustic guitar" not in non_bass_text and "rhythm guitar" not in non_bass_text):
        roles.append("lead_guitar")
    if has_bass:
        roles.append("bass")
    if any(k in text for k in ("drums", "drum set", "drum kit", "drummer", "membranophone")):
        roles.append("drums")
    if any(k in text for k in ("percussion", "conga", "bongo", "timpani", "tambourine", "marimba")):
        roles.append("percussion")
    if any(k in text for k in ("piano", "grand piano", "electric piano")):
        roles.append("piano")
    if any(k in text for k in ("synthesizer", "synth", "electronic", "sampler", "programming", "theremin")):
        roles.append("synth")
    if any(k in text for k in ("keyboard", "organ", "hammond", "harpsichord", "keytar")):
        roles.append("keyboards")
    if any(k in text for k in ("turntable", "dj", "disc jockey", "scratching", "decks")):
        roles.append("dj")
    if any(k in text for k in ("violin", "fiddle")):
        roles.append("violin")
    if "cello" in text:
        roles.append("cello")
    if "saxophone" in text or "sax" in text:
        roles.append("sax")
    if "trumpet" in text or "cornet" in text or "flugelhorn" in text:
        roles.append("trumpet")
    if "trombone" in text:
        roles.append("trombone")
    if "accordion" in text or "harmonika" in text or "concertina" in text:
        roles.append("accordion")
    if has_backing and "lead_vocals" not in roles and "guitar_vocals" not in roles and "bass_vocals" not in roles:
        roles.append("backing_vocals")

    # Deduplicate preserving order
    seen = []
    for r in roles:
        if r not in seen:
            seen.append(r)
    return seen


def fetch_wikidata_artists():
    artists = {}

    def ingest_rows(rows, kind, default_country=None):
        for r in rows:
            qid = r["item"]["value"].rsplit("/", 1)[-1]
            raw_label = r.get("itemLabel", {}).get("value", "").strip()
            if not raw_label or raw_label == qid:
                continue
            name = clean_name(raw_label)
            if not name:
                continue
            cc = r.get("cc", {}).get("value", default_country or "")
            mb = r.get("mb", {}).get("value", "")
            dc = r.get("dc", {}).get("value", "")
            inc = parse_year(r.get("inc", {}).get("value"))
            dis = parse_year(r.get("dis", {}).get("value"))
            sl = int(r.get("sl", {}).get("value", 0))
            ent = artists.setdefault(
                qid,
                {
                    "wd": qid,
                    "n": name,
                    "a": [],
                    "c": cc,
                    "t": kind,
                    "g": [],
                    "y": [inc, dis],
                    "mb": mb,
                    "dc": dc,
                    "sl": sl,
                    "m": [],
                    "src": ["wikidata"],
                    "rel": 0.65,
                },
            )
            if raw_label != name and raw_label not in ent["a"]:
                ent["a"].append(raw_label)
            if cc and not ent["c"]:
                ent["c"] = cc
            if mb and not ent["mb"]:
                ent["mb"] = mb
            if dc and not ent["dc"]:
                ent["dc"] = dc
            if inc and not ent["y"][0]:
                ent["y"][0] = inc
            if dis and not ent["y"][1]:
                ent["y"][1] = dis
            ent["sl"] = max(ent["sl"], sl)

    print("Fetching Hungarian bands from Wikidata...")
    hu_bands = sparql_cached(
        "hu_bands",
        """
SELECT DISTINCT ?item ?itemLabel ?mb ?dc ?inc ?dis ?sl WHERE {
  ?item wdt:P31/wdt:P279* wd:Q215380 ; wdt:P495 wd:Q28 ; wikibase:sitelinks ?sl .
  OPTIONAL { ?item wdt:P434 ?mb }
  OPTIONAL { ?item wdt:P1953 ?dc }
  OPTIONAL { ?item wdt:P571 ?inc }
  OPTIONAL { ?item wdt:P576 ?dis }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "hu,en". }
}
""",
    )
    ingest_rows(hu_bands, "group", "HU")

    print("Fetching Hungarian solo musicians from Wikidata...")
    hu_solo = sparql_cached(
        "hu_solo",
        """
SELECT DISTINCT ?item ?itemLabel ?mb ?dc ?inc ?sl WHERE {
  ?item wdt:P31 wd:Q5 ; wdt:P27 wd:Q28 ; wdt:P434 ?mb ; wikibase:sitelinks ?sl .
  ?item wdt:P106 ?occ .
  VALUES ?occ { wd:Q177220 wd:Q639669 wd:Q36834 wd:Q488205 wd:Q855091 }
  OPTIONAL { ?item wdt:P1953 ?dc }
  OPTIONAL { ?item wdt:P2031 ?inc }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "hu,en". }
}
""",
    )
    ingest_rows(hu_solo, "person", "HU")

    print("Fetching global notable bands from Wikidata...")
    for page, min_sl, max_sl in [
        ("global_bands_1", 25, 999999),
        ("global_bands_2", 14, 24),
        ("global_bands_3", 9, 13),
    ]:
        rows = sparql_cached(
            page,
            f"""
SELECT DISTINCT ?item ?itemLabel ?cc ?mb ?dc ?inc ?dis ?sl WHERE {{
  ?item wdt:P31 wd:Q215380 ; wdt:P434 ?mb ; wikibase:sitelinks ?sl .
  FILTER(?sl >= {min_sl} && ?sl <= {max_sl})
  OPTIONAL {{ ?item wdt:P495 ?country . ?country wdt:P297 ?cc }}
  OPTIONAL {{ ?item wdt:P1953 ?dc }}
  OPTIONAL {{ ?item wdt:P571 ?inc }}
  OPTIONAL {{ ?item wdt:P576 ?dis }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,hu". }}
}}
""",
        )
        ingest_rows(rows, "group")

    print("Fetching global notable solo artists from Wikidata...")
    for page, min_sl, max_sl in [
        ("global_solo_1", 40, 999999),
        ("global_solo_2", 26, 39),
    ]:
        rows = sparql_cached(
            page,
            f"""
SELECT DISTINCT ?item ?itemLabel ?cc ?mb ?dc ?inc ?sl WHERE {{
  ?item wdt:P31 wd:Q5 ; wdt:P434 ?mb ; wikibase:sitelinks ?sl .
  ?item wdt:P106 wd:Q177220 .
  FILTER(?sl >= {min_sl} && ?sl <= {max_sl})
  OPTIONAL {{ ?item wdt:P27 ?country . ?country wdt:P297 ?cc }}
  OPTIONAL {{ ?item wdt:P1953 ?dc }}
  OPTIONAL {{ ?item wdt:P2031 ?inc }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,hu". }}
}}
""",
        )
        ingest_rows(rows, "person")

    print(f"Collected {len(artists)} base entities from Wikidata.")

    # Batch enrich genres + aliases from Wikidata (chunks of 200 QIDs)
    qids = sorted(artists.keys(), key=lambda q: (-int(artists[q]["c"] == "HU"), -artists[q]["sl"]))
    # Cap at 7800 entities to keep size lean while comfortably exceeding 6000
    qids = qids[:7800]
    artists = {q: artists[q] for q in qids}

    chunk_size = 200
    print(f"Fetching genres & aliases in {len(qids)//chunk_size + 1} chunks...")
    for idx in range(0, len(qids), chunk_size):
        chunk = qids[idx : idx + chunk_size]
        values = " ".join(f"wd:{q}" for q in chunk)
        rows = sparql_cached(
            f"meta_{idx//chunk_size}",
            f"""
SELECT ?item (GROUP_CONCAT(DISTINCT ?genreLabel; separator="|") AS ?genres)
             (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts)
WHERE {{
  VALUES ?item {{ {values} }}
  OPTIONAL {{ ?item wdt:P136 ?genre . ?genre rdfs:label ?genreLabel . FILTER(LANG(?genreLabel)="en") }}
  OPTIONAL {{ ?item skos:altLabel ?alt . FILTER(LANG(?alt) IN ("hu","en")) }}
}} GROUP BY ?item
""",
        )
        for r in rows:
            qid = r["item"]["value"].rsplit("/", 1)[-1]
            ent = artists.get(qid)
            if not ent:
                continue
            gs = [g.strip() for g in r.get("genres", {}).get("value", "").split("|") if g.strip()]
            als = [a.strip() for a in r.get("alts", {}).get("value", "").split("|") if a.strip()]
            for g in gs[:6]:
                if g not in ent["g"]:
                    ent["g"].append(g)
            for a in als[:6]:
                if a != ent["n"] and a not in ent["a"]:
                    ent["a"].append(a)

    # Fetch Wikidata band members (P527 / P463) for top 2200 groups
    group_qids = [q for q in qids if artists[q]["t"] == "group"][:2200]
    m_chunk = 80
    print(f"Fetching Wikidata band members for {len(group_qids)} groups...")
    for idx in range(0, len(group_qids), m_chunk):
        chunk = group_qids[idx : idx + m_chunk]
        values = " ".join(f"wd:{q}" for q in chunk)
        rows = sparql_cached(
            f"members_{idx//m_chunk}",
            f"""
SELECT ?band ?member ?memberLabel ?start ?end
       (GROUP_CONCAT(DISTINCT ?instLabel; separator="|") AS ?insts)
       (GROUP_CONCAT(DISTINCT ?occLabel; separator="|") AS ?occs)
WHERE {{
  VALUES ?band {{ {values} }}
  {{ ?band p:P527 ?stmt . ?stmt ps:P527 ?member . }}
  UNION
  {{ ?member p:P463 ?stmt . ?stmt ps:P463 ?band . }}
  OPTIONAL {{ ?stmt pq:P580 ?start }}
  OPTIONAL {{ ?stmt pq:P582 ?end }}
  OPTIONAL {{ ?member wdt:P1303 ?inst . ?inst rdfs:label ?instLabel . FILTER(LANG(?instLabel)="en") }}
  OPTIONAL {{ ?member wdt:P106 ?occ . ?occ rdfs:label ?occLabel . FILTER(LANG(?occLabel)="en") }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "hu,en". }}
}} GROUP BY ?band ?member ?memberLabel ?start ?end
""",
        )
        by_band = {}
        for r in rows:
            bq = r["band"]["value"].rsplit("/", 1)[-1]
            mq = r["member"]["value"].rsplit("/", 1)[-1]
            mname = r.get("memberLabel", {}).get("value", "").strip()
            if not mname or mname == mq:
                continue
            insts = [x.strip() for x in r.get("insts", {}).get("value", "").split("|") if x.strip()]
            occs = [x.strip() for x in r.get("occs", {}).get("value", "").split("|") if x.strip()]
            b = parse_year(r.get("start", {}).get("value"))
            e = parse_year(r.get("end", {}).get("value"))
            roles = map_instruments_to_roles(insts + occs)
            by_band.setdefault(bq, []).append(
                {"n": mname, "r": roles, "i": insts[:4], "b": b, "e": e}
            )
        for bq, mems in by_band.items():
            ent = artists.get(bq)
            if not ent or not mems:
                continue
            # Deduplicate same member/period
            seen = set()
            clean_mems = []
            for m in mems:
                key = (m["n"], m["b"], m["e"])
                if key in seen:
                    continue
                seen.add(key)
                clean_mems.append(m)
            ent["m"] = clean_mems[:24]
            ent["rel"] = max(ent["rel"], 0.8)

    # Also fetch solo artist primary instruments from Wikidata for HU + top global soloists
    solo_qids = [q for q in qids if artists[q]["t"] == "person"][:1500]
    print(f"Fetching solo artist instruments for {len(solo_qids)} artists...")
    for idx in range(0, len(solo_qids), 150):
        chunk = solo_qids[idx : idx + 150]
        values = " ".join(f"wd:{q}" for q in chunk)
        rows = sparql_cached(
            f"soloinst_{idx//150}",
            f"""
SELECT ?item
       (GROUP_CONCAT(DISTINCT ?instLabel; separator="|") AS ?insts)
       (GROUP_CONCAT(DISTINCT ?occLabel; separator="|") AS ?occs)
WHERE {{
  VALUES ?item {{ {values} }}
  OPTIONAL {{ ?item wdt:P1303 ?inst . ?inst rdfs:label ?instLabel . FILTER(LANG(?instLabel)="en") }}
  OPTIONAL {{ ?item wdt:P106 ?occ . ?occ rdfs:label ?occLabel . FILTER(LANG(?occLabel)="en") }}
}} GROUP BY ?item
""",
        )
        for r in rows:
            qid = r["item"]["value"].rsplit("/", 1)[-1]
            ent = artists.get(qid)
            if not ent:
                continue
            insts = [x.strip() for x in r.get("insts", {}).get("value", "").split("|") if x.strip()]
            occs = [x.strip() for x in r.get("occs", {}).get("value", "").split("|") if x.strip()]
            roles = map_instruments_to_roles(insts + occs) or ["lead_vocals"]
            ent["m"] = [{"n": ent["n"], "r": roles, "i": insts[:4], "b": ent["y"][0], "e": None}]
            ent["rel"] = max(ent["rel"], 0.78)

    return artists


def enrich_from_musicbrainz(artists):
    """Enrich priority & top Hungarian/global bands with MusicBrainz member relations."""
    by_name = {}
    for qid, ent in artists.items():
        by_name.setdefault(ent["n"].casefold(), []).append(ent)
        for al in ent["a"]:
            by_name.setdefault(al.casefold(), []).append(ent)

    targets = []
    seen_mb = set()

    # 1. Named priority bands
    for name, cc in PRIORITY_BANDS:
        cands = by_name.get(name.casefold(), [])
        picked = None
        for c in cands:
            if c.get("mb") and (not cc or c.get("c") == cc):
                picked = c
                break
        if not picked and cands and cands[0].get("mb"):
            picked = cands[0]
        if not picked:
            # Query MusicBrainz search directly for priority band
            q = f'artist:"{name}"' + (f" AND country:{cc}" if cc else "")
            try:
                res = mb_cached(f"search_{name}_{cc}", f"artist/?query={urllib.parse.quote(q)}&fmt=json&limit=3")
                for a in res.get("artists", []):
                    if not cc or a.get("country") == cc or a.get("score", 0) == 100:
                        mbid = a["id"]
                        picked = {
                            "wd": "",
                            "n": a["name"],
                            "a": [al["name"] for al in a.get("aliases", [])[:5]],
                            "c": a.get("country") or cc or "",
                            "t": "person" if a.get("type") == "Person" else "group",
                            "g": [t["name"] for t in a.get("tags", [])[:5]],
                            "y": [parse_year((a.get("life-span") or {}).get("begin")), parse_year((a.get("life-span") or {}).get("end"))],
                            "mb": mbid,
                            "dc": "",
                            "sl": 999,
                            "m": [],
                            "src": ["musicbrainz"],
                            "rel": 0.9,
                        }
                        artists[f"mb:{mbid}"] = picked
                        break
            except Exception as e:
                print(f"  MB search failed for {name}: {e}", file=sys.stderr)
        if picked and picked.get("mb") and picked["mb"] not in seen_mb:
            seen_mb.add(picked["mb"])
            targets.append(picked)

    # 2. Top Hungarian bands missing detailed members
    hu_groups = sorted(
        [e for e in artists.values() if e["c"] == "HU" and e["t"] == "group" and e.get("mb")],
        key=lambda e: (-e["sl"], e["n"]),
    )
    for e in hu_groups[:140]:
        if e["mb"] not in seen_mb:
            seen_mb.add(e["mb"])
            targets.append(e)

    # 3. Top global groups lacking members
    global_groups = sorted(
        [e for e in artists.values() if e["t"] == "group" and e.get("mb") and len(e["m"]) < 2],
        key=lambda e: (-e["sl"], e["n"]),
    )
    for e in global_groups[:80]:
        if e["mb"] not in seen_mb:
            seen_mb.add(e["mb"])
            targets.append(e)

    print(f"Enriching {len(targets)} bands from MusicBrainz WS2 API...")
    for idx, ent in enumerate(targets, 1):
        mbid = ent["mb"]
        try:
            detail = mb_cached(f"artist_{mbid}", f"artist/{mbid}?inc=artist-rels+aliases+genres&fmt=json")
        except Exception as e:
            print(f"  [{idx}/{len(targets)}] MB failed for {ent['n']} ({mbid}): {e}", file=sys.stderr)
            continue

        if "musicbrainz" not in ent["src"]:
            ent["src"].append("musicbrainz")
        if detail.get("country") and not ent["c"]:
            ent["c"] = detail["country"]
        ls = detail.get("life-span") or {}
        if parse_year(ls.get("begin")) and not ent["y"][0]:
            ent["y"][0] = parse_year(ls.get("begin"))
        if parse_year(ls.get("end")) and not ent["y"][1]:
            ent["y"][1] = parse_year(ls.get("end"))

        for g in detail.get("genres", [])[:6]:
            gn = g.get("name", "").strip()
            if gn and gn not in ent["g"]:
                ent["g"].append(gn)
        for al in detail.get("aliases", [])[:6]:
            an = al.get("name", "").strip()
            if an and an != ent["n"] and an not in ent["a"]:
                ent["a"].append(an)

        # Merge member-of-band relations by (member name, begin, end)
        merged = {}
        for rel in detail.get("relations", []):
            if rel.get("type") != "member of band":
                continue
            mname = (rel.get("artist") or {}).get("name", "").strip()
            if not mname:
                continue
            b = parse_year(rel.get("begin"))
            e = parse_year(rel.get("end"))
            attrs = [a for a in rel.get("attributes", []) if a not in ("original", "founder", "minor", "guest", "touring")]
            key = (mname, b, e)
            rec = merged.setdefault(key, {"n": mname, "i": [], "b": b, "e": e})
            for a in attrs:
                if a not in rec["i"]:
                    rec["i"].append(a)

        if merged:
            # Index any existing Wikidata member roles/instruments by normalized name as fallback
            wd_by_name = {}
            for wm in ent.get("m", []):
                key_n = wm["n"].casefold()
                if wm.get("r") or wm.get("i"):
                    wd_by_name.setdefault(key_n, {"r": [], "i": []})
                    for x in wm.get("r", []):
                        if x not in wd_by_name[key_n]["r"]:
                            wd_by_name[key_n]["r"].append(x)
                    for x in wm.get("i", []):
                        if x not in wd_by_name[key_n]["i"]:
                            wd_by_name[key_n]["i"].append(x)

            mb_members = []
            for rec in merged.values():
                roles = map_instruments_to_roles(rec["i"])
                insts = rec["i"][:5]
                if not roles and rec["n"].casefold() in wd_by_name:
                    fb = wd_by_name[rec["n"].casefold()]
                    roles = fb["r"][:]
                    if not insts:
                        insts = fb["i"][:5]
                mb_members.append(
                    {"n": rec["n"], "r": roles, "i": insts, "b": rec["b"], "e": rec["e"]}
                )
            # Keep active/recent members first so current lineups are never truncated
            mb_members.sort(key=lambda m: (m["e"] is not None, -(m["e"] or 9999), m["b"] or 9999, m["n"]))
            ent["m"] = mb_members[:48]
            ent["rel"] = 0.95

        if idx % 25 == 0:
            print(f"  Enriched {idx}/{len(targets)} bands...")


def active_member_count(ent):
    mems = ent.get("m") or []
    if not mems:
        return 1 if ent["t"] == "person" else None
    # Count members without end date (or latest active year)
    current_names = {m["n"] for m in mems if m.get("e") is None}
    if current_names:
        return len(current_names)
    latest_end = max((m.get("e") or 0) for m in mems)
    latest_names = {m["n"] for m in mems if m.get("e") is None or m.get("e") == latest_end}
    return len(latest_names) or len({m["n"] for m in mems})


def finalize_and_write(artists):
    records = []
    for ent in artists.values():
        k = active_member_count(ent)
        rec = {
            "n": ent["n"],
            "c": ent["c"],
            "t": ent["t"],
            "g": ent["g"][:5],
            "src": ent["src"],
            "rel": round(ent["rel"], 2),
        }
        if ent["a"]:
            rec["a"] = ent["a"][:6]
        if k is not None:
            rec["k"] = k
        if ent["m"]:
            rec["m"] = ent["m"]
        if ent["y"][0] or ent["y"][1]:
            rec["y"] = ent["y"]
        ids = {}
        if ent.get("mb"):
            ids["mb"] = ent["mb"]
        if ent.get("wd"):
            ids["wd"] = ent["wd"]
        if ent.get("dc"):
            ids["dc"] = ent["dc"]
        if ids:
            rec["id"] = ids
        records.append((ent["c"] == "HU", len(ent.get("m", [])), ent["sl"], rec))

    records.sort(key=lambda x: (not x[0], -x[2], -x[1], x[3]["n"].lower()))
    final = [x[3] for x in records]
    hu_count = sum(1 for r in final if r.get("c") == "HU")
    with_members = sum(1 for r in final if r.get("m"))

    payload = {
        "version": 1,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sources": ["Wikidata SPARQL", "MusicBrainz WS2 API"],
        "counts": {
            "total": len(final),
            "hungarian": hu_count,
            "withMembers": with_members,
        },
        "artists": final,
    }

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("const BANDS_DB=")
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";")

    print(
        f"Wrote {len(final)} artists ({hu_count} HU, {with_members} with verified members) "
        f"-> {os.path.getsize(OUT_JSON)/1024:.1f} KB JSON / {os.path.getsize(OUT_JS)/1024:.1f} KB JS"
    )


def main():
    ensure_dirs()
    artists = fetch_wikidata_artists()
    enrich_from_musicbrainz(artists)
    finalize_and_write(artists)


if __name__ == "__main__":
    main()
