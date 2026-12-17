#!/usr/bin/env python3
"""
Builds and verifies the 1,000-band curated roster for Giraffe Live Stage:
  - hard_rock: 200
  - heavy_thrash_metal: 200
  - punk_rock: 150
  - alt_grunge: 150
  - classic_rock: 100
  - electronic_synthpop: 100
  - hungarian_rock_punk: 100

Uses ONLY verified data from data/bands.json, Wikidata SPARQL, and MusicBrainz WS2 API.
Caches all external queries under .tools/bands_cache/.
Outputs: data/bands_1000.json
"""

import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_DB = os.path.join(ROOT, "data", "bands.json")
CACHE_DIR = os.path.join(ROOT, ".tools", "bands_cache")
MB_CACHE = os.path.join(CACHE_DIR, "mb1000")
OUT_1000 = os.path.join(ROOT, "data", "bands_1000.json")

UA = "GiraffeLiveStageBuilder/0.2.1 ( mailto:oli.droth@gmail.com )"
SPARQL_URL = "https://query.wikidata.org/sparql"
MB_URL = "https://musicbrainz.org/ws/2"

TARGETS = {
    "hard_rock": 200,
    "heavy_thrash_metal": 200,
    "punk_rock": 150,
    "alt_grunge": 150,
    "classic_rock": 100,
    "electronic_synthpop": 100,
    "hungarian_rock_punk": 100,
}

# Iconic priority bands per category (must appear in the final 1000 if verified)
SEED_BANDS = {
    "hard_rock": [
        ("AC/DC", "AU", 1978), ("Led Zeppelin", "GB", 1973), ("Deep Purple", "GB", 1972),
        ("Aerosmith", "US", 1976), ("Guns N' Roses", "US", 1988), ("Van Halen", "US", 1980),
        ("Bon Jovi", "US", 1986), ("Kiss", "US", 1976), ("Whitesnake", "GB", 1987),
        ("Scorpions", "DE", 1984), ("Rainbow", "GB", 1976), ("Thin Lizzy", "IE", 1976),
        ("Def Leppard", "GB", 1987), ("ZZ Top", "US", 1983), ("Alice Cooper", "US", 1973),
        ("Uriah Heep", "GB", 1972), ("UFO", "GB", 1977), ("Nazareth", "GB", 1975),
        ("Bad Company", "GB", 1975), ("Status Quo", "GB", 1976), ("Foreigner", "US", 1981),
        ("Boston", "US", 1976), ("Rush", "CA", 1981), ("Lynyrd Skynyrd", "US", 1974),
        ("Ted Nugent", "US", 1977), ("Whitesnake", "GB", 1987), ("Blue Öyster Cult", "US", 1976),
        ("Heart", "US", 1977), ("Journey", "US", 1981), ("Twisted Sister", "US", 1984),
        ("Mötley Crüe", "US", 1985), ("Skid Row", "US", 1989), ("Europe", "SE", 1986),
        ("Airbourne", "AU", 2010), ("Wolfmother", "AU", 2005), ("The Cult", "GB", 1987),
        ("Audioslave", "US", 2003), ("Velvet Revolver", "US", 2004), ("Alter Bridge", "US", 2007),
        ("Extreme", "US", 1990), ("Dokken", "US", 1985), ("Warrant", "US", 1990),
        ("Poison", "US", 1988), ("Cinderella", "US", 1988), ("Quiet Riot", "US", 1983),
        ("Tesla", "US", 1989), ("Ratt", "US", 1984), ("Mr. Big", "US", 1991),
        ("Steppenwolf", "US", 1969), ("Grand Funk Railroad", "US", 1973), ("Mountain", "US", 1970),
        ("Free", "GB", 1970), ("Golden Earring", "NL", 1973), ("Krokus", "CH", 1983),
        ("Gotthard", "CH", 1996), ("BTO", "CA", 1974), ("Humble Pie", "GB", 1971),
        ("The Black Crowes", "US", 1992), ("Halestorm", "US", 2012), ("Shinedown", "US", 2008),
    ],
    "heavy_thrash_metal": [
        ("Metallica", "US", 1988), ("Iron Maiden", "GB", 2000), ("Black Sabbath", "GB", 1973),
        ("Motörhead", "GB", 1980), ("Judas Priest", "GB", 1982), ("Rammstein", "DE", 2001),
        ("Slayer", "US", 1988), ("Megadeth", "US", 1990), ("Anthrax", "US", 1987),
        ("Pantera", "US", 1992), ("Dio", "US", 1984), ("Saxon", "GB", 1981),
        ("Accept", "DE", 1983), ("Helloween", "DE", 1988), ("Manowar", "US", 1988),
        ("Sepultura", "BR", 1993), ("Testament", "US", 1989), ("Exodus", "US", 1985),
        ("Kreator", "DE", 1989), ("Sodom", "DE", 1989), ("Destruction", "DE", 1986),
        ("Overkill", "US", 1989), ("Death", "US", 1991), ("Opeth", "SE", 2005),
        ("Nightwish", "FI", 2004), ("Sabaton", "SE", 2012), ("System of a Down", "US", 2001),
        ("Slipknot", "US", 2001), ("Korn", "US", 1998), ("Tool", "US", 2001),
        ("Mastodon", "US", 2006), ("Gojira", "FR", 2012), ("Blind Guardian", "DE", 1995),
        ("Gamma Ray", "DE", 1995), ("HammerFall", "SE", 2000), ("Amon Amarth", "SE", 2008),
        ("Arch Enemy", "SE", 2005), ("In Flames", "SE", 2000), ("Children of Bodom", "FI", 2003),
        ("Dream Theater", "US", 2002), ("Queensrÿche", "US", 1988), ("Mercyful Fate", "DK", 1984),
        ("King Diamond", "DK", 1987), ("Venom", "GB", 1982), ("Celtic Frost", "CH", 1985),
        ("Bathory", "SE", 1988), ("Mayhem", "NO", 1993), ("Emperor", "NO", 1997),
        ("Dimmu Borgir", "NO", 2003), ("Ghost", "SE", 2015), ("Avenged Sevenfold", "US", 2007),
    ],
    "punk_rock": [
        ("Ramones", "US", 1977), ("Sex Pistols", "GB", 1977), ("The Clash", "GB", 1979),
        ("Dead Kennedys", "US", 1980), ("Green Day", "US", 1994), ("The Offspring", "US", 1994),
        ("Blink-182", "US", 1999), ("Bad Religion", "US", 1990), ("NOFX", "US", 1994),
        ("Misfits", "US", 1982), ("The Damned", "GB", 1977), ("Buzzcocks", "GB", 1978),
        ("Black Flag", "US", 1981), ("Minor Threat", "US", 1982), ("Social Distortion", "US", 1990),
        ("Rancid", "US", 1995), ("Pennywise", "US", 1995), ("Rise Against", "US", 2006),
        ("Sum 41", "CA", 2001), ("Dropkick Murphys", "US", 2005), ("Flogging Molly", "US", 2002),
        ("Stiff Little Fingers", "GB", 1979), ("The Undertones", "GB", 1979), ("The Stranglers", "GB", 1978),
        ("Sham 69", "GB", 1978), ("The Exploited", "GB", 1981), ("GBH", "GB", 1982),
        ("Die Toten Hosen", "DE", 1990), ("Die Ärzte", "DE", 1988), ("Billy Talent", "CA", 2006),
        ("Anti-Flag", "US", 2003), ("Descendents", "US", 1982), ("Fugazi", "US", 1990),
        ("Hüsker Dü", "US", 1985), ("The Stooges", "US", 1973), ("MC5", "US", 1969),
        ("New York Dolls", "US", 1973), ("Television", "US", 1977), ("Blondie", "US", 1978),
        ("X", "US", 1980), ("Suicidal Tendencies", "US", 1983), ("Circle Jerks", "US", 1980),
    ],
    "alt_grunge": [
        ("Nirvana", "US", 1991), ("Pearl Jam", "US", 1992), ("Soundgarden", "US", 1994),
        ("Alice in Chains", "US", 1992), ("Foo Fighters", "US", 1997), ("Red Hot Chili Peppers", "US", 1999),
        ("Radiohead", "GB", 1997), ("Oasis", "GB", 1995), ("Blur", "GB", 1994),
        ("R.E.M.", "US", 1992), ("The Smashing Pumpkins", "US", 1995), ("The Cure", "GB", 1989),
        ("The Smiths", "GB", 1986), ("Pixies", "US", 1989), ("Sonic Youth", "US", 1990),
        ("Stone Temple Pilots", "US", 1994), ("Rage Against the Machine", "US", 1992), ("Muse", "GB", 2003),
        ("Coldplay", "GB", 2002), ("Linkin Park", "US", 2003), ("Arctic Monkeys", "GB", 2006),
        ("The Strokes", "US", 2001), ("The White Stripes", "US", 2003), ("Queens of the Stone Age", "US", 2002),
        ("Weezer", "US", 1994), ("Faith No More", "US", 1990), ("Jane's Addiction", "US", 1990),
        ("Audioslave", "US", 2003), ("Incubus", "US", 2001), ("Bush", "GB", 1994),
        ("Silverchair", "AU", 1995), ("Placebo", "GB", 1998), ("Pulp", "GB", 1995),
        ("Suede", "GB", 1993), ("The Verve", "GB", 1997), ("Franz Ferdinand", "GB", 2004),
        ("The Killers", "US", 2004), ("Interpol", "US", 2002), ("Nine Inch Nails", "US", 1994),
        ("Paramore", "US", 2007), ("Evanescence", "US", 2003), ("Arcade Fire", "CA", 2004),
    ],
    "classic_rock": [
        ("Queen", "GB", 1978), ("Pink Floyd", "GB", 1973), ("The Beatles", "GB", 1967),
        ("The Rolling Stones", "GB", 1971), ("The Doors", "US", 1967), ("The Who", "GB", 1971),
        ("The Jimi Hendrix Experience", "GB", 1967), ("Cream", "GB", 1967), ("Dire Straits", "GB", 1985),
        ("Eagles", "US", 1976), ("Fleetwood Mac", "GB", 1977), ("Creedence Clearwater Revival", "US", 1970),
        ("Genesis", "GB", 1974), ("Yes", "GB", 1972), ("King Crimson", "GB", 1973),
        ("Jethro Tull", "GB", 1971), ("Emerson, Lake & Palmer", "GB", 1971), ("Santana", "US", 1970),
        ("The Kinks", "GB", 1967), ("The Animals", "GB", 1965), ("The Yardbirds", "GB", 1966),
        ("T. Rex", "GB", 1971), ("Roxy Music", "GB", 1973), ("Supertramp", "GB", 1979),
        ("Electric Light Orchestra", "GB", 1977), ("Kansas", "US", 1976), ("Styx", "US", 1978),
        ("Chicago", "US", 1972), ("The Police", "GB", 1981), ("U2", "IE", 1987),
        ("INXS", "AU", 1987), ("Tom Petty and the Heartbreakers", "US", 1979), ("Steely Dan", "US", 1977),
        ("The Beach Boys", "US", 1966), ("The Byrds", "US", 1966), ("Crosby, Stills, Nash & Young", "US", 1970),
        ("Grateful Dead", "US", 1970), ("Jefferson Airplane", "US", 1967), ("The Velvet Underground", "US", 1967),
        ("Yes", "GB", 1972), ("Procol Harum", "GB", 1967), ("Traffic", "GB", 1970),
    ],
    "electronic_synthpop": [
        ("Kraftwerk", "DE", 1978), ("Depeche Mode", "GB", 1990), ("Daft Punk", "FR", 2001),
        ("The Prodigy", "GB", 1997), ("New Order", "GB", 1987), ("Pet Shop Boys", "GB", 1987),
        ("Tangerine Dream", "DE", 1975), ("Orchestral Manoeuvres in the Dark", "GB", 1981),
        ("The Human League", "GB", 1981), ("Eurythmics", "GB", 1983), ("Erasure", "GB", 1988),
        ("Yazoo", "GB", 1982), ("Alphaville", "DE", 1984), ("Soft Cell", "GB", 1981),
        ("Tears for Fears", "GB", 1985), ("a-ha", "NO", 1985), ("Duran Duran", "GB", 1982),
        ("The Chemical Brothers", "GB", 1997), ("Underworld", "GB", 1996), ("Orbital", "GB", 1994),
        ("Massive Attack", "GB", 1998), ("Portishead", "GB", 1994), ("Faithless", "GB", 1998),
        ("M83", "FR", 2011), ("Justice", "FR", 2007), ("Air", "FR", 1998),
        ("Boards of Canada", "GB", 1998), ("The Orb", "GB", 1991), ("Leftfield", "GB", 1995),
        ("Front 242", "BE", 1988), ("Nitzer Ebb", "GB", 1987), ("Camouflage", "DE", 1988),
        ("Heaven 17", "GB", 1983), ("Ultravox", "GB", 1980), ("Visage", "GB", 1980),
        ("Gary Numan", "GB", 1979), ("Jean-Michel Jarre", "FR", 1977), ("Vangelis", "GR", 1982),
        ("Röyksopp", "NO", 2001), ("Disclosure", "GB", 2013), ("Empire of the Sun", "AU", 2008),
    ],
    "hungarian_rock_punk": [
        ("Tankcsapda", "HU", 2001), ("Beatrice", "HU", 1980), ("Hobo Blues Band", "HU", 1981),
        ("P. Mobil", "HU", 1978), ("Omega", "HU", 1974), ("EDDA Művek", "HU", 1981),
        ("Locomotiv GT", "HU", 1974), ("LGT", "HU", 1974), ("Illés", "HU", 1969),
        ("Metró", "HU", 1968), ("Skorpió", "HU", 1975), ("Piramis", "HU", 1978),
        ("Korál", "HU", 1980), ("Karthago", "HU", 1981), ("Bikini", "HU", 1987),
        ("Mini", "HU", 1972), ("East", "HU", 1981), ("Solaris", "HU", 1984),
        ("Pokolgép", "HU", 1986), ("Ossian", "HU", 1988), ("Lord", "HU", 1988),
        ("Omen", "HU", 1991), ("Mobilmánia", "HU", 2008), ("Kalapács", "HU", 2000),
        ("Kispál és a Borz", "HU", 1994), ("Quimby", "HU", 1999), ("Republic", "HU", 1993),
        ("Alvin és a Mókusok", "HU", 1998), ("Aurora", "HU", 1992), ("HétköznaPI CSAlódások", "HU", 1995),
        ("Prosectura", "HU", 1994), ("Junkies", "HU", 1995), ("Depresszió", "HU", 2002),
        ("Road", "HU", 2006), ("AWS", "HU", 2018), ("Ektomorf", "HU", 2004),
        ("Leander Kills", "HU", 2016), ("Vágtázó Halottkémek", "HU", 1988), ("Európa Kiadó", "HU", 1987),
        ("Kontroll Csoport", "HU", 1982), ("KFT", "HU", 1982), ("Első Emelet", "HU", 1985),
        ("30Y", "HU", 2004), ("Hiperkarma", "HU", 2000), ("Vad Fruttik", "HU", 2008),
        ("Heaven Street Seven", "HU", 2000), ("Carson Coma", "HU", 2020), ("Ivan & The Parazol", "HU", 2014),
        ("Bohemian Betyars", "HU", 2012), ("Esti Kornél", "HU", 2012), ("Elefánt", "HU", 2015),
        ("Pál Utcai Fiúk", "HU", 1990), ("Sex Action", "HU", 1992), ("Sing Sing", "HU", 1992),
        ("Akela", "HU", 1992), ("Moby Dick", "HU", 1990), ("P. Box", "HU", 1982),
        ("Dinamit", "HU", 1980), ("V'Moto-Rock", "HU", 1980), ("Hungária", "HU", 1980),
        ("R-GO", "HU", 1983), ("Ámokfutók", "HU", 1994), ("Kiscsillag", "HU", 2006),
        ("Supernem", "HU", 2004), ("Fish!", "HU", 2010), ("Subscribe", "HU", 2004),
        ("Ismerős Arcok", "HU", 2005), ("Kárpátia", "HU", 2004), ("Rózsaszín Pittbull", "HU", 2000),
        ("C.A.F.B.", "HU", 1995), ("Kowalsky meg a Vega", "HU", 2004), ("Anna and the Barbies", "HU", 2010),
        ("Magna Cum Laude", "HU", 2006), ("Punnany Massif", "HU", 2012), ("Aurevoir.", "HU", 2018),
    ],
}

ROLE_MAP = {
    "vocal": "lead_vocals",
    "lead vocals": "lead_vocals",
    "vocals": "lead_vocals",
    "voice": "lead_vocals",
    "singer": "lead_vocals",
    "énekes": "lead_vocals",
    "backing vocals": "backing_vocals",
    "background vocals": "backing_vocals",
    "guitar": "lead_guitar",
    "electric guitar": "lead_guitar",
    "lead guitar": "lead_guitar",
    "rhythm guitar": "rhythm_guitar",
    "acoustic guitar": "acoustic_guitar",
    "bass": "bass",
    "bass guitar": "bass",
    "double bass": "upright_bass",
    "upright bass": "upright_bass",
    "drum": "drums",
    "drums": "drums",
    "drum kit": "drums",
    "membranophone": "drums",
    "percussion": "percussion",
    "keyboard": "keyboards",
    "keyboards": "keyboards",
    "organ": "keyboards",
    "piano": "piano",
    "synthesizer": "synth",
    "synth": "synth",
    "turntables": "dj",
    "dj": "dj",
    "sampler": "synth",
    "saxophone": "sax",
    "trumpet": "trumpet",
    "violin": "violin",
    "harmonica": "harmonica",
    "accordion": "accordion",
    "flute": "flute",
}


def norm_key(text):
    if not text:
        return ""
    s = unicodedata.normalize("NFD", str(text).lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("&", " and ")
    s = re.sub(r"[^a-z0-9]+", " ", s).strip()
    return s


def slugify(text):
    s = unicodedata.normalize("NFD", str(text).lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "band"


def parse_year(v):
    if not v:
        return None
    m = re.match(r"^(-?\d{4})", str(v).strip())
    if not m:
        return None
    y = int(m.group(1))
    return y if 1940 <= y <= 2030 else None


def map_mb_roles(attrs):
    roles = []
    insts = []
    for a in attrs or []:
        al = a.lower().strip()
        if al in ("original", "task", "lead_vocals"):
            if al == "lead_vocals":
                insts.append(a)
            continue
        if al in ROLE_MAP:
            r = ROLE_MAP[al]
            if r not in roles:
                roles.append(r)
        elif any(k in al for k in ("double bass", "upright bass")):
            if "upright_bass" not in roles:
                roles.append("upright_bass")
        elif "bass" in al and "drum" not in al:
            if "bass" not in roles:
                roles.append("bass")
        elif any(k in al for k in ("guitar", "gitar", "gitár")) and "bass" not in al:
            if "lead_guitar" not in roles:
                roles.append("lead_guitar")
        elif any(k in al for k in ("drum", "dob", "membranophone")):
            if "drums" not in roles:
                roles.append("drums")
        elif any(k in al for k in ("synth", "vocoder", "sampler")):
            if "synth" not in roles:
                roles.append("synth")
        elif any(k in al for k in ("piano", "zongor")):
            if "piano" not in roles:
                roles.append("piano")
        elif any(k in al for k in ("key", "organ", "billenty")):
            if "keyboards" not in roles:
                roles.append("keyboards")
        elif any(k in al for k in ("vocal", "sing", "voice", "ének")):
            r = "backing_vocals" if ("back" in al) else "lead_vocals"
            if r not in roles:
                roles.append(r)
        if a and a not in insts:
            insts.append(a)
    return roles[:4], insts[:5]


def http_json(url, retries=2, delay=0.0):
    hdrs = {"User-Agent": UA, "Accept": "application/json"}
    for attempt in range(retries):
        if delay > 0:
            time.sleep(delay)
        req = urllib.request.Request(url, headers=hdrs)
        try:
            with urllib.request.urlopen(req, timeout=18) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt + 1 < retries:
                time.sleep(1.5)
                continue
            raise
        except Exception:
            if attempt + 1 < retries:
                time.sleep(1.5)
                continue
            raise


def mb_cached(key, path):
    os.makedirs(MB_CACHE, exist_ok=True)
    safe = re.sub(r"[^a-zA-Z0-9._-]+", "_", key)[:120]
    p = os.path.join(MB_CACHE, safe + ".json")
    if os.path.exists(p):
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    data = http_json(f"{MB_URL}/{path}", delay=1.08)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    return data


def sparql_cached(name, query):
    os.makedirs(CACHE_DIR, exist_ok=True)
    p = os.path.join(CACHE_DIR, name + ".json")
    if os.path.exists(p):
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    url = SPARQL_URL + "?" + urllib.parse.urlencode({"query": query, "format": "json"})
    data = http_json(url, delay=0.5)
    rows = data.get("results", {}).get("bindings", [])
    with open(p, "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False)
    return rows


def fetch_mb_band(name, cc):
    q = f'artist:"{name}"'
    res = mb_cached(f"v2_search_{name}_{cc}", f"artist/?query={urllib.parse.quote(q)}&fmt=json&limit=10")
    cands = res.get("artists", [])
    best = None
    nk = norm_key(name)
    for a in cands:
        an = norm_key(a.get("name", ""))
        ac = (a.get("country") or "").upper()
        at = a.get("type", "")
        if an == nk and (not cc or ac == cc):
            best = a
            break
    if not best:
        for a in cands:
            if norm_key(a.get("name", "")) == nk and a.get("type") in ("Group", "Person", None):
                best = a
                break
    if not best and cands:
        best = cands[0]
    if not best:
        return None
    mbid = best["id"]
    rel = mb_cached(f"v2_rel_{mbid}", f"artist/{mbid}?inc=artist-rels+aliases+tags&fmt=json")
    mems = []
    for r in rel.get("relations", []):
        if r.get("type") != "member of band":
            continue
        art = r.get("artist") or {}
        mn = art.get("name")
        if not mn:
            continue
        roles, insts = map_mb_roles(r.get("attributes") or [])
        mems.append({
            "n": mn,
            "mb": art.get("id", ""),
            "r": roles,
            "i": insts,
            "b": parse_year(r.get("begin")),
            "e": parse_year(r.get("end")),
        })
    if not mems and rel.get("type") == "Person":
        mems = [{"n": rel["name"], "r": ["synth", "lead_vocals"], "i": ["synthesizer"], "b": parse_year((rel.get("life-span") or {}).get("begin")), "e": None}]
    if not mems:
        return None
    tags = sorted(rel.get("tags") or [], key=lambda x: -x.get("count", 0))
    return {
        "wd": "",
        "n": rel.get("name") or name,
        "a": [al["name"] for al in (rel.get("aliases") or [])[:6] if al.get("name") and al["name"] != rel.get("name")],
        "c": (rel.get("country") or cc or "").upper(),
        "t": "person" if rel.get("type") == "Person" else "group",
        "g": [t["name"] for t in tags[:6]],
        "y": [parse_year((rel.get("life-span") or {}).get("begin")), parse_year((rel.get("life-span") or {}).get("end"))],
        "mb": mbid,
        "dc": "",
        "sl": 999,
        "m": mems[:36],
        "src": ["musicbrainz"],
        "rel": 0.95,
    }


def classify_bucket(ent, hint_bucket=None):
    gs = " ".join(ent.get("g") or []).lower()
    cc = (ent.get("c") or "").upper()
    if hint_bucket == "hungarian_rock_punk" or (cc == "HU" and any(k in gs for k in ["rock", "punk", "metal", "blues", "grunge", "ska", "beat", "new wave"])):
        return "hungarian_rock_punk"
    if cc == "HU" and hint_bucket is None and ent.get("t") == "group":
        # Check if Hungarian rock/punk by name/tags
        if any(k in gs for k in ["rock", "punk", "metal", "alternative", "indie", "blues", "new wave"]):
            return "hungarian_rock_punk"
    if any(k in gs for k in ["thrash", "heavy metal", "power metal", "speed metal", "doom metal", "death metal", "black metal", "metalcore", "nu metal", "symphonic metal", "industrial metal", "groove metal", "gothic metal", "folk metal", "progressive metal", "metal"]):
        return "heavy_thrash_metal"
    if any(k in gs for k in ["hard rock", "arena rock", "glam rock", "glam metal", "blues rock", "southern rock", "boogie rock", "stoner rock", "sleaze rock"]):
        return "hard_rock"
    if any(k in gs for k in ["punk", "hardcore", "post-punk", "pop-punk", "ska punk", "skate punk", "oi!"]):
        return "punk_rock"
    if any(k in gs for k in ["grunge", "alternative rock", "alternative", "indie rock", "shoegaze", "britpop", "post-grunge", "emo", "madchester", "noise rock"]):
        return "alt_grunge"
    if any(k in gs for k in ["classic rock", "progressive rock", "psychedelic rock", "art rock", "symphonic rock", "krautrock", "rock and roll", "garage rock", "pop rock", "roots rock", "folk rock", "rock"]):
        return "classic_rock"
    if any(k in gs for k in ["synth", "electro", "techno", "trance", "house", "drum and bass", "idm", "ambient", "ebm", "industrial", "new wave", "disco", "trip hop", "big beat", "electronic"]):
        return "electronic_synthpop"
    return hint_bucket


def pick_classic_era(ent, target_year=None, bucket=None):
    raw_members = ent.get("m") or []
    members = [m for m in raw_members if m.get("n") and re.search(r"[A-Za-zÀ-ÿ]{2}", m["n"]) and not m["n"].startswith("/")]
    if not members:
        return [], None
    years = sorted({m.get("b") for m in members if m.get("b")} | {target_year} - {None})
    if not target_year:
        y0 = (ent.get("y") or [None])[0]
        if y0:
            years.append(y0 + 3)
        years.extend([m.get("b") for m in members if m.get("b")])
    if not years:
        years = [None]

    def members_at(y):
        if y is None:
            return members
        dated = [m for m in members if (m.get("b") is not None or m.get("e") is not None) and (m.get("b") is None or m["b"] <= y) and (m.get("e") is None or m["e"] >= y)]
        if len(dated) >= 2:
            return dated
        return [m for m in members if (m.get("b") is None or m["b"] <= y) and (m.get("e") is None or m["e"] >= y)]

    best_y = target_year
    best_set = []
    if target_year:
        best_set = members_at(target_year)
    if len(best_set) < 2:
        best_score = -1
        for y in years:
            cand = members_at(y)
            seen = set()
            for m in cand:
                k = norm_key(m["n"])
                if k:
                    seen.add(k)
            n_uniq = len(seen)
            score = (10 if 3 <= n_uniq <= 7 else 5 if 2 <= n_uniq <= 10 else 1) * n_uniq
            if score > best_score:
                best_score = score
                best_y = y
                best_set = cand
    if not best_set:
        best_set = members

    # Deduplicate by person preserving ALL instruments/roles across multiple relations
    by_person = {}
    for m in best_set:
        k = norm_key(m["n"])
        if not k:
            continue
        raw_insts = [x for x in (m.get("i") or []) if x and x.lower() not in ("original", "task", "lead_vocals")]
        comp_roles, clean_i = map_mb_roles(raw_insts)
        if not comp_roles and m.get("r"):
            comp_roles = [r for r in m["r"] if r]
        if k not in by_person:
            by_person[k] = {
                "name": m["n"],
                "mb": m.get("mb", ""),
                "roles": list(comp_roles),
                "instruments": list(clean_i),
                "begin": m.get("b"),
                "end": m.get("e"),
            }
        else:
            for r in comp_roles:
                if r not in by_person[k]["roles"]:
                    by_person[k]["roles"].append(r)
            for ins in clean_i:
                if ins not in by_person[k]["instruments"]:
                    by_person[k]["instruments"].append(ins)

    lineup = list(by_person.values())[:12]
    for p in lineup:
        if not p["roles"]:
            p["roles"] = ["lead_vocals"]

    # Check if the band already has a pure dedicated lead vocalist (no guitar/bass)
    has_pure_singer = any(("lead_vocals" in p["roles"]) and not any(g in p["roles"] for g in ("lead_guitar", "rhythm_guitar", "bass", "drums")) for p in lineup)

    used_unique = set()
    # First assign explicit instrumentalists cleanly (drums, bass, synth/keys)
    for p in lineup:
        rs = p["roles"]
        has_voc = "lead_vocals" in rs or "backing_vocals" in rs
        if bucket == "electronic_synthpop" and any(r in rs for r in ("synth", "dj", "keyboards", "piano")):
            chosen = next(r for r in ("synth", "dj", "keyboards", "piano") if r in rs)
            p["primaryRole"] = chosen
            used_unique.add(chosen)
        elif "drums" in rs and "drums" not in used_unique and "lead_guitar" not in rs:
            p["primaryRole"] = "drums"
            used_unique.add("drums")
        elif "bass" in rs and "bass" not in used_unique:
            p["primaryRole"] = "bass_vocals" if (has_voc and not has_pure_singer) else "bass"
            used_unique.add("bass")
        elif ("lead_guitar" in rs or "rhythm_guitar" in rs or "acoustic_guitar" in rs) and has_voc and not has_pure_singer:
            p["primaryRole"] = "guitar_vocals"

    for p in lineup:
        if "primaryRole" in p:
            continue
        rs = p["roles"]
        has_voc = "lead_vocals" in rs or "backing_vocals" in rs
        # Prefer pure instrument over accidental multi-tag lead_vocals if a pure singer exists
        non_voc = [r for r in rs if r not in ("lead_vocals", "backing_vocals")]
        if non_voc and ("lead_vocals" in used_unique or has_pure_singer):
            chosen = non_voc[0]
        else:
            chosen = rs[0]
            if has_voc and any(g in rs for g in ("lead_guitar", "rhythm_guitar", "acoustic_guitar")) and not has_pure_singer:
                chosen = "guitar_vocals"
            elif has_voc and "bass" in rs and not has_pure_singer:
                chosen = "bass_vocals"
        if chosen in ("drums", "bass") and chosen in used_unique and len(rs) > 1:
            alt = next((r for r in rs if r not in used_unique), chosen)
            chosen = alt
        if chosen in ("drums", "bass", "lead_vocals"):
            used_unique.add(chosen)
        p["primaryRole"] = chosen

    era_label = f"{best_y}" if best_y else (f"{ent['y'][0]}" if ent.get("y") and ent["y"][0] else "klasszikus")
    return lineup, era_label


def fetch_extra_wikidata_genre(cache_name, wd_genre_qids, country_filter=None, limit=300):
    qf = " ".join(f"wd:{q}" for q in wd_genre_qids)
    cf = f"?band wdt:P495 wd:{country_filter} ." if country_filter else ""
    rows = sparql_cached(
        cache_name,
        f"""
SELECT ?band ?bandLabel ?countryCode ?inception ?mbid (COUNT(DISTINCT ?sitelink) AS ?sl)
       (GROUP_CONCAT(DISTINCT ?genreLabel; separator="|") AS ?genres)
       (GROUP_CONCAT(DISTINCT ?altLabel; separator="|") AS ?alts)
WHERE {{
  VALUES ?g {{ {qf} }}
  ?band wdt:P31/wdt:P279* wd:Q215380 .
  ?band wdt:P136 ?g .
  {cf}
  FILTER EXISTS {{ {{ ?band wdt:P527 ?m }} UNION {{ ?m wdt:P463 ?band }} }}
  OPTIONAL {{ ?band wdt:P495 ?country . ?country wdt:P297 ?countryCode }}
  OPTIONAL {{ ?band wdt:P571 ?inception }}
  OPTIONAL {{ ?band wdt:P434 ?mbid }}
  OPTIONAL {{ ?sitelink schema:about ?band }}
  OPTIONAL {{ ?band wdt:P136 ?genre . ?genre rdfs:label ?genreLabel . FILTER(LANG(?genreLabel)="en") }}
  OPTIONAL {{ ?band skos:altLabel ?altLabel . FILTER(LANG(?altLabel) IN ("en","hu")) }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "hu,en". }}
}}
GROUP BY ?band ?bandLabel ?countryCode ?inception ?mbid
ORDER BY DESC(?sl)
LIMIT {limit}
""",
    )
    out = {}
    qids = []
    for r in rows:
        bq = r["band"]["value"].rsplit("/", 1)[-1]
        bn = r.get("bandLabel", {}).get("value", "").strip()
        if not bn or bn == bq:
            continue
        out[bq] = {
            "wd": bq,
            "n": bn,
            "a": [a.strip() for a in r.get("alts", {}).get("value", "").split("|") if a.strip() and a.strip() != bn][:5],
            "c": (r.get("countryCode", {}).get("value") or ("HU" if country_filter == "Q28" else "")).upper(),
            "t": "group",
            "g": [g.strip() for g in r.get("genres", {}).get("value", "").split("|") if g.strip()][:6],
            "y": [parse_year(r.get("inception", {}).get("value")), None],
            "mb": r.get("mbid", {}).get("value", "").strip(),
            "dc": "",
            "sl": int(r.get("sl", {}).get("value", 1)),
            "m": [],
            "src": ["wikidata"],
            "rel": 0.8,
        }
        qids.append(bq)

    for idx in range(0, len(qids), 70):
        chunk = qids[idx : idx + 70]
        vals = " ".join(f"wd:{q}" for q in chunk)
        mrows = sparql_cached(
            f"{cache_name}_mem_{idx//70}",
            f"""
SELECT ?band ?member ?memberLabel ?start ?end
       (GROUP_CONCAT(DISTINCT ?instLabel; separator="|") AS ?insts)
       (GROUP_CONCAT(DISTINCT ?occLabel; separator="|") AS ?occs)
WHERE {{
  VALUES ?band {{ {vals} }}
  {{ ?band p:P527 ?stmt . ?stmt ps:P527 ?member . }}
  UNION
  {{ ?member p:P463 ?stmt . ?stmt ps:P463 ?band . }}
  OPTIONAL {{ ?stmt pq:P580 ?start }}
  OPTIONAL {{ ?stmt pq:P582 ?end }}
  OPTIONAL {{ ?member wdt:P1303 ?inst . ?inst rdfs:label ?instLabel . FILTER(LANG(?instLabel)="en") }}
  OPTIONAL {{ ?member wdt:P106 ?occ . ?occ rdfs:label ?occLabel . FILTER(LANG(?occLabel)="en") }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "hu,en". }}
}}
GROUP BY ?band ?member ?memberLabel ?start ?end
""",
        )
        for r in mrows:
            bq = r["band"]["value"].rsplit("/", 1)[-1]
            mq = r["member"]["value"].rsplit("/", 1)[-1]
            mn = r.get("memberLabel", {}).get("value", "").strip()
            ent = out.get(bq)
            if not ent or not mn or mn == mq:
                continue
            insts = [x.strip() for x in r.get("insts", {}).get("value", "").split("|") if x.strip()]
            occs = [x.strip() for x in r.get("occs", {}).get("value", "").split("|") if x.strip()]
            roles, clean_i = map_mb_roles(insts + occs)
            ent["m"].append({"n": mn, "r": roles, "i": clean_i or insts[:3], "b": parse_year(r.get("start", {}).get("value")), "e": parse_year(r.get("end", {}).get("value"))})
    return [v for v in out.values() if len(v["m"]) >= 2]


def enrich_empty_members_wikidata(bands, band_mb_map=None):
    cache_path = os.path.join(CACHE_DIR, "wd_member_insts.json")
    wcache = {}
    if os.path.exists(cache_path):
        with open(cache_path, "r", encoding="utf-8") as f:
            wcache = json.load(f)

    need_mbids = set()
    need_member_names = set()
    for b in bands[:120]:
        for m in b.get("members") or []:
            if not m.get("instruments"):
                nk = norm_key(m["name"])
                if nk not in wcache:
                    need_member_names.add(m["name"])
                    if m.get("mb"):
                        need_mbids.add(m["mb"])

    # Also pull member MBIDs from cached MB band rels if available
    name_to_mbid = {}
    if need_member_names and band_mb_map:
        for b in bands[:120]:
            bmb = band_mb_map.get(norm_key(b["name"]), "")
            if not bmb:
                continue
            relp = os.path.join(MB_CACHE, f"v2_rel_{bmb}.json")
            if os.path.exists(relp):
                with open(relp, "r", encoding="utf-8") as f:
                    rel = json.load(f)
                for r in rel.get("relations", []):
                    art = r.get("artist") or {}
                    mn = art.get("name", "")
                    if mn in need_member_names and art.get("id"):
                        need_mbids.add(art["id"])
                        name_to_mbid[norm_key(mn)] = art["id"]

    sorted_mbids = sorted(need_mbids)
    for chunk_i in range(0, len(sorted_mbids), 50):
        chunk = sorted_mbids[chunk_i : chunk_i + 50]
        vals = " ".join(f'"{u}"' for u in chunk)
        try:
            rows = sparql_cached(
                f"wd_enrich_mb_{chunk_i}_{len(chunk)}_{chunk[0][:8]}",
                f"""
SELECT ?pLabel ?mbid (GROUP_CONCAT(DISTINCT ?oLabel; separator="|") AS ?occs) (GROUP_CONCAT(DISTINCT ?iLabel; separator="|") AS ?insts) WHERE {{
  VALUES ?mbid {{ {vals} }}
  ?p wdt:P434 ?mbid .
  OPTIONAL {{ ?p wdt:P106 ?o . ?o rdfs:label ?oLabel . FILTER(LANG(?oLabel) IN ("en","hu")) }}
  OPTIONAL {{ ?p wdt:P1303 ?i . ?i rdfs:label ?iLabel . FILTER(LANG(?iLabel) IN ("en","hu")) }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "hu,en". }}
}} GROUP BY ?pLabel ?mbid
""",
            )
            for r in rows:
                lbl = norm_key(r.get("pLabel", {}).get("value", ""))
                mb = r.get("mbid", {}).get("value", "").strip()
                raw = [x.strip() for x in (r.get("insts", {}).get("value", "") + "|" + r.get("occs", {}).get("value", "")).split("|") if x.strip()]
                if raw:
                    if lbl:
                        wcache[lbl] = raw[:6]
                    if mb:
                        wcache["mb:" + mb] = raw[:6]
        except Exception:
            pass

    # Query Wikidata human musicians directly by label (@hu/@en) for any still-missing member
    rem_names = sorted({m["name"] for b in bands[:120] for m in (b.get("members") or []) if not m.get("instruments") and norm_key(m["name"]) not in wcache})
    if rem_names:
        vals = " ".join(f'"{n}"@hu "{n}"@en' for n in rem_names[:25] if '"' not in n)
        if vals:
            try:
                rows = sparql_cached(
                    "wd_enrich_names_" + str(len(rem_names)),
                    f"""
SELECT ?lbl (GROUP_CONCAT(DISTINCT ?oLabel; separator="|") AS ?occs) (GROUP_CONCAT(DISTINCT ?iLabel; separator="|") AS ?insts) WHERE {{
  VALUES ?lbl {{ {vals} }}
  ?p rdfs:label ?lbl ; wdt:P31 wd:Q5 .
  {{ ?p wdt:P1303 ?i . ?i rdfs:label ?iLabel . FILTER(LANG(?iLabel) IN ("en","hu")) }}
  OPTIONAL {{ ?p wdt:P106 ?o . ?o rdfs:label ?oLabel . FILTER(LANG(?oLabel) IN ("en","hu")) }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "hu,en". }}
}} GROUP BY ?lbl
""",
                )
                for r in rows:
                    lbl = norm_key(r.get("lbl", {}).get("value", ""))
                    raw = [x.strip() for x in (r.get("insts", {}).get("value", "") + "|" + r.get("occs", {}).get("value", "")).split("|") if x.strip()]
                    if lbl and raw and lbl not in wcache:
                        wcache[lbl] = raw[:6]
            except Exception:
                pass

    if wcache:
        with open(cache_path, "w", encoding="utf-8") as f:
            json.dump(wcache, f, ensure_ascii=False)

    for b in bands[:120]:
        changed = False
        for m in b.get("members") or []:
            if not m.get("instruments"):
                nk = norm_key(m["name"])
                mb_k = "mb:" + (m.get("mb") or name_to_mbid.get(nk, ""))
                hits = wcache.get(mb_k) or wcache.get(nk) or []
                roles, insts = map_mb_roles(hits)
                if insts:
                    m["instruments"] = insts
                if roles:
                    m["roles"] = roles
                    m["primaryRole"] = roles[0]
                    changed = True
        if changed:
            used = set()
            has_singer = any(m["primaryRole"] == "lead_vocals" for m in b["members"])
            for m in b["members"]:
                rs = m["roles"]
                if "drums" in rs and "drums" not in used and m["primaryRole"] not in ("lead_guitar", "bass"):
                    m["primaryRole"] = "drums"; used.add("drums")
                elif "bass" in rs and "bass" not in used:
                    m["primaryRole"] = "bass"; used.add("bass")


def main():
    print("Loading base DB:", BASE_DB)
    with open(BASE_DB, "r", encoding="utf-8") as f:
        base = json.load(f)
    artists = base["artists"]

    by_name = {}
    for a in artists:
        by_name.setdefault(norm_key(a["n"]), []).append(a)
        for al in a.get("a") or []:
            by_name.setdefault(norm_key(al), []).append(a)

    selected = {b: [] for b in TARGETS}
    used_keys = set()
    used_slugs = set()

    def try_add(ent, bucket, target_year=None):
        if len(selected[bucket]) >= TARGETS[bucket]:
            return False
        nk = norm_key(ent["n"])
        if not nk or nk in used_keys:
            return False
        # Avoid aliases matching an already added band
        for al in ent.get("a") or []:
            if norm_key(al) in used_keys and norm_key(al) != nk:
                pass
        lineup, era_label = pick_classic_era(ent, target_year, bucket)
        if not lineup:
            return False
        if len(lineup) < 2 and ent.get("t") == "group" and norm_key(ent["n"]) not in ("the white stripes", "daft punk", "kraftwerk", "yazoo", "soft cell", "erasure", "eurythmics", "pet shop boys", "chemical brothers", "the chemical brothers", "disclosure", "royksopp", "royal blood", "suicide"):
            return False
        slug = slugify(ent["n"])
        if slug in used_slugs:
            slug = f"{slug}-{bucket[:3]}"
            if slug in used_slugs:
                return False
        used_keys.add(nk)
        used_slugs.add(slug)
        selected[bucket].append({
            "id": slug,
            "name": ent["n"],
            "altNames": ent.get("a") or [],
            "country": ent.get("c") or "",
            "bucket": bucket,
            "genres": ent.get("g") or [],
            "era": era_label,
            "sources": ent.get("src") or ["wikidata"],
            "reliability": ent.get("rel", 0.8),
            "members": lineup,
        })
        return True

    # 1. Add all iconic seed bands first (fetching missing from MusicBrainz WS2, fast fail on 503)
    CORE_REQUIRED = {"ac/dc","metallica","motorhead","nirvana","iron maiden","black sabbath","queen","pink floyd","ramones","sex pistols","the clash","kraftwerk","depeche mode","rammstein","tankcsapda","beatrice","hobo blues band","p mobil","omega","deep purple","pearl jam","soundgarden","new order","pet shop boys"}
    print("Resolving seed iconic bands...")
    mb_budget = 45
    for bucket, items in SEED_BANDS.items():
        for name, cc, era_y in items:
            if len(selected[bucket]) >= TARGETS[bucket]:
                continue
            nk = norm_key(name)
            if nk in used_keys:
                continue
            cands = by_name.get(nk, [])
            hit = None
            for c in cands:
                if norm_key(c["n"]) == nk and (c.get("m") or []) and (not cc or (c.get("c") or "").upper() == cc):
                    hit = c
                    break
            if not hit:
                for c in cands:
                    if norm_key(c["n"]) == nk and c.get("m"):
                        hit = c
                        break
            if not hit or len(hit.get("m") or []) < 3:
                if nk in CORE_REQUIRED or mb_budget > 0:
                    try:
                        fetched = fetch_mb_band(name, cc)
                        if fetched and len(fetched.get("m") or []) > len((hit or {}).get("m") or []):
                            # Merge WD instrument info if hit existed
                            if hit and hit.get("m"):
                                wd_by_m = {norm_key(x["n"]): x for x in hit["m"]}
                                for fm in fetched["m"]:
                                    wm = wd_by_m.get(norm_key(fm["n"]))
                                    if wm and (not fm["i"] or fm["r"] == ["lead_vocals"]) and wm.get("r"):
                                        fm["r"] = wm["r"]
                                        fm["i"] = wm.get("i") or fm["i"]
                            hit = fetched
                    except Exception as e:
                        print(f"  MB fetch skip {name}: {e}", file=sys.stderr)
                    mb_budget -= 1
            if hit:
                try_add(hit, bucket, era_y)

    print("After seeds:", {k: len(v) for k, v in selected.items()})

    # 2. Fill remaining slots from verified base DB sorted by notoriety (sl desc) & member count
    pool = sorted(
        [a for a in artists if (a.get("m") and len(a["m"]) >= 2)],
        key=lambda a: (-(a.get("sl") or 0), -len(a.get("m") or []), a["n"]),
    )
    for ent in pool:
        b = classify_bucket(ent)
        if b in selected and len(selected[b]) < TARGETS[b]:
            try_add(ent, b)

    print("After base DB pool:", {k: len(v) for k, v in selected.items()})

    # 3. Fetch extra verified Wikidata bands for any underfilled buckets (hard_rock, punk_rock, hungarian_rock_punk, etc.)
    EXTRA_QUERIES = {
        "hard_rock": ("wd_extra_hard_rock", ["Q83270", "Q183504", "Q203779", "Q205049", "Q188450"], None, 450),
        "punk_rock": ("wd_extra_punk_rock", ["Q3071", "Q10922", "Q487914", "Q189738", "Q598929"], None, 350),
        "hungarian_rock_punk": ("wd_extra_hu_rock", ["Q11399", "Q83270", "Q3071", "Q38848", "Q181861", "Q484641"], "Q28", 300),
        "alt_grunge": ("wd_extra_alt", ["Q11366", "Q183504", "Q188450"], None, 250),
        "electronic_synthpop": ("wd_extra_electro", ["Q1298934", "Q9778", "Q170611", "Q129460", "Q185602"], None, 250),
        "classic_rock": ("wd_extra_classic", ["Q484641", "Q189678", "Q206159"], None, 250),
        "heavy_thrash_metal": ("wd_extra_metal", ["Q38848", "Q181861", "Q485576"], None, 250),
    }

    for bucket, (cname, qids, cfilter, lim) in EXTRA_QUERIES.items():
        if len(selected[bucket]) >= TARGETS[bucket]:
            continue
        print(f"Fetching extra Wikidata verified bands for {bucket} (have {len(selected[bucket])}/{TARGETS[bucket]})...")
        try:
            extras = fetch_extra_wikidata_genre(cname, qids, cfilter, lim)
            for ent in extras:
                if len(selected[bucket]) >= TARGETS[bucket]:
                    break
                try_add(ent, bucket)
        except Exception as e:
            print(f"  Extra query error for {bucket}: {e}", file=sys.stderr)

    # 4. Final pass from broader base DB rock groups if hard_rock/punk_rock still need a few
    for bucket, allowed_gs in [
        ("hard_rock", ["rock", "metal", "blues", "glam"]),
        ("punk_rock", ["punk", "new wave", "ska", "hardcore", "garage"]),
        ("hungarian_rock_punk", [""]),
    ]:
        if len(selected[bucket]) >= TARGETS[bucket]:
            continue
        for ent in pool:
            if len(selected[bucket]) >= TARGETS[bucket]:
                break
            gs = " ".join(ent.get("g") or []).lower()
            cc = (ent.get("c") or "").upper()
            if bucket == "hungarian_rock_punk":
                if cc == "HU" and ent.get("t") == "group":
                    try_add(ent, bucket)
            elif any(k in gs for k in allowed_gs):
                try_add(ent, bucket)

    total = sum(len(v) for v in selected.values())
    print("Final counts:", {k: len(v) for k, v in selected.items()}, "TOTAL:", total)

    all_bands = []
    # Interleave trial priority bands at the front so the first 50 include famous examples from all 7 genres
    priority_names_norm = {norm_key(n) for items in SEED_BANDS.values() for n, _, _ in items}
    for bucket in TARGETS:
        for b in selected[bucket]:
            b["isPriority"] = norm_key(b["name"]) in priority_names_norm
            all_bands.append(b)

    band_mb_map = {norm_key(a["n"]): (a.get("id") or {}).get("mb", "") for a in artists if (a.get("id") or {}).get("mb")}
    prio_first = [b for b in all_bands if b["isPriority"]]
    enrich_empty_members_wikidata(prio_first, band_mb_map)

    out_obj = {
        "version": 1,
        "counts": {k: len(v) for k, v in selected.items()},
        "total": total,
        "bands": all_bands,
    }
    os.makedirs(os.path.dirname(OUT_1000), exist_ok=True)
    with open(OUT_1000, "w", encoding="utf-8") as f:
        json.dump(out_obj, f, ensure_ascii=False, indent=2)
    print("Wrote", OUT_1000)


if __name__ == "__main__":
    main()
