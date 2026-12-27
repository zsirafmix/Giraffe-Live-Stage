(() => {
 const KEY = 'gls_settings_v1';
 const DEFAULTS = {
  autoBand: true,
  realLineup: true,
  randomBand: false,
  eraAccurate: true,
  autoStudio: true,
  projectorMode: false,
  motionIntensity: 1.0,
  humorLevel: 1.0,
  animalFreq: 1.0,
  eventFreq: 1.0,
  syncChoreo: true,
  stageEffects: true,
  gfxDetail: 'high',
  fpsMode: 60,
  batterySaver: false,
  packCacheLimitMb: 100,
  crazyLevel: 1,
  venueId: 'auto',
  audioProfile: 'auto',
  avSyncMs: 0,
  audioDebug: false,
  coverDurationSec: 10,
  showLyrics: true
 };

 function readDeviceProfile() {
  try {
   if (window.Native && window.Native.deviceProfile) {
    return JSON.parse(window.Native.deviceProfile() || '{}');
   }
  } catch (e) {}
  return {};
 }
 const PROFILE = readDeviceProfile();

 function load() {
  let raw = null;
  try {
   raw = localStorage.getItem(KEY);
  } catch (e) {}
  try {
   if (!raw) {
    const init = Object.assign({}, DEFAULTS);
    if (PROFILE.projector || PROFILE.lowRam) init.projectorMode = true;
    return init;
   }
   return Object.assign({}, DEFAULTS, JSON.parse(raw));
  } catch (e) {
   const fallback = Object.assign({}, DEFAULTS);
   if (PROFILE.projector || PROFILE.lowRam) fallback.projectorMode = true;
   return fallback;
  }
 }

 const state = load();
 if ((PROFILE.tv || PROFILE.projector) && document.body) {
  document.body.classList.add('tv');
 }

 function save() {
  try {
   localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {}
  window.dispatchEvent(new CustomEvent('gls:settings', { detail: state }));
 }

 function togglePanel(open) {
  const dlg = document.getElementById('settingsModal');
  if (!dlg) return;
  if (open === undefined) open = !dlg.classList.contains('open');
  dlg.classList.toggle('open', open);
  const bgEls = [document.querySelector('header'), document.querySelector('main')];
  for (const el of bgEls) {
   if (!el) continue;
   if (open) el.setAttribute('inert', '');
   else el.removeAttribute('inert');
  }
  if (open) {
   if (dlg._refreshCacheLine) dlg._refreshCacheLine();
   const first = dlg.querySelector('input,button');
   if (first) setTimeout(() => first.focus(), 20);
  } else {
   const gear = document.querySelector('button[title="Beállítások"]');
   if (gear) gear.focus();
  }
 }

 function buildModal() {
  if (document.getElementById('settingsModal')) return;
  const wrap = document.createElement('div');
  wrap.id = 'settingsModal';
  wrap.innerHTML = `
   <div class="set-card" role="dialog" aria-label="Beállítások">
    <div class="row" style="justify-content:space-between;margin-bottom:8px">
     <strong>⚙ Koncertbeállítások</strong>
     <div class="row">
      <button type="button" id="syncDbBtn" title="Zenekari adatbázis frissítése GitHubról">↻ Zenekar-DB</button>
      <button type="button" id="closeSetBtn">✕</button>
     </div>
    </div>
    <div class="set-grid">
     <label><input type="checkbox" data-k="autoBand"> Automatikus zenekarfelismerés</label>
     <label><input type="checkbox" data-k="realLineup"> Valós felállás használata</label>
     <label><input type="checkbox" data-k="eraAccurate"> Korhű zenekari felállás</label>
     <label><input type="checkbox" data-k="randomBand"> Véletlenszerű zenekar</label>
     <label><input type="checkbox" data-k="syncChoreo"> Szinkronizált koreográfiák</label>
     <label><input type="checkbox" data-k="autoStudio"> Automatikus stúdióváltás (beszéd)</label>
     <label><input type="checkbox" data-k="stageEffects"> Színpadi effektek</label>
     <label><input type="checkbox" data-k="projectorMode"> Projektor mód (Wanbo Dali 1)</label>
     <label><input type="checkbox" data-k="batterySaver"> Energiatakarékos mód</label>
     <label><input type="checkbox" data-k="showLyrics"> Dalszöveg a színpadon</label>
     <label class="range"><span>Mozgás intenzitása</span><input type="range" min="0.3" max="1.8" step="0.1" data-k="motionIntensity"></label>
     <label class="range"><span>Humor szintje</span><input type="range" min="0" max="2" step="0.2" data-k="humorLevel"></label>
     <label class="range"><span>Állatok gyakorisága</span><input type="range" min="0" max="2" step="0.2" data-k="animalFreq"></label>
     <label class="range"><span>Őrült események</span><input type="range" min="0" max="2" step="0.2" data-k="eventFreq"></label>
     <label class="range"><span>Lemezborító ideje (mp)</span><input type="range" min="3" max="30" step="1" data-k="coverDurationSec"></label>
     <label class="range"><span>Grafikai részletesség</span>
      <select data-k="gfxDetail">
       <option value="high">Magas</option>
       <option value="medium">Közepes</option>
       <option value="low">Alacsony</option>
      </select>
     </label>
     <label class="range"><span>Képfrissítés</span>
      <select data-k="fpsMode">
       <option value="60">60 FPS</option>
       <option value="30">30 FPS</option>
      </select>
     </label>
     <label class="range"><span>Tárhelykorlát</span>
      <select data-k="packCacheLimitMb">
       <option value="50">50 MB</option>
       <option value="100">100 MB</option>
       <option value="250">250 MB</option>
       <option value="500">500 MB</option>
      </select>
     </label>
     <label class="range"><span>Őrültségi szint</span>
      <select data-k="crazyLevel">
       <option value="0">0 – Realistic</option>
       <option value="1">1 – Normal</option>
       <option value="2">2 – Party</option>
       <option value="3">3 – Crazy</option>
       <option value="4">4 – Madness</option>
       <option value="5">5 – Total Chaos</option>
      </select>
     </label>
     <label class="range"><span>Koncerthelyszín</span>
      <select data-k="venueId">
       <option value="auto">Automatikus (műfajhoz)</option>
       <option value="festival">Óriási rockfesztivál</option>
       <option value="punk_club">Földalatti punkklub</option>
       <option value="pub">Kocsma</option>
       <option value="castle">Középkori vár</option>
       <option value="saloon">Vadnyugati szalon</option>
       <option value="space_station">Űrállomás</option>
       <option value="moon">Holdfelszín</option>
       <option value="desert">Sivatag</option>
       <option value="beach">Tengerpart</option>
       <option value="ship">Hajó</option>
       <option value="jungle">Dzsungel</option>
       <option value="snow_peak">Havas hegycsúcs</option>
       <option value="garage">Garázs</option>
       <option value="rooftop">Panelház teteje</option>
       <option value="village_fair">Falunap</option>
       <option value="circus">Bolondos cirkusz</option>
       <option value="volcano">Vulkán</option>
       <option value="train">Vonat</option>
       <option value="opera">Operaház</option>
       <option value="underwater">Víz alatti világ</option>
      </select>
     </label>
    </div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap">
     <button type="button" id="clearPackBtn" style="padding:5px 10px;border-radius:6px;background:#262b3b;color:#fff5d8;border:1px solid #3c425a;cursor:pointer">Cache törlése</button>
     <small id="packCacheLine" style="color:#adb3c6"></small>
    </div>
    <small id="bandInfoLine" style="display:block;margin-top:8px;color:#adb3c6"></small>
   </div>`;
  document.body.appendChild(wrap);

  function refreshCacheLine() {
   const el = wrap.querySelector('#packCacheLine');
   if (!el || !window.GLS_PACKS) return;
   const st = window.GLS_PACKS.getCacheStats();
   const mb = ((st.bytes || 0) / (1024 * 1024)).toFixed(1);
   el.textContent = `Karakter-cache: ${st.cachedBands || 0} zenekar (${mb} / ${st.limitMb || state.packCacheLimitMb} MB)`;
  }

  wrap.addEventListener('click', e => {
   if (e.target === wrap) togglePanel(false);
  });
  wrap.querySelector('#closeSetBtn').onclick = () => togglePanel(false);
  wrap.querySelector('#syncDbBtn').onclick = () => {
   if (window.Native && window.Native.syncBands) window.Native.syncBands(true);
  };
  wrap.querySelector('#clearPackBtn').onclick = () => {
   if (window.GLS_PACKS) window.GLS_PACKS.clearCache().then(refreshCacheLine);
  };
  wrap._refreshCacheLine = refreshCacheLine;

  wrap.querySelectorAll('[data-k]').forEach(el => {
   const k = el.dataset.k;
   if (el.type === 'checkbox') {
    el.checked = Boolean(state[k]);
    el.onchange = () => { state[k] = el.checked; save(); };
   } else if (el.type === 'range') {
    el.value = String(state[k]);
    el.oninput = () => { state[k] = parseFloat(el.value); save(); };
   } else {
    el.value = String(state[k]);
    el.onchange = () => {
     state[k] = (k === 'fpsMode' || k === 'packCacheLimitMb' || k === 'crazyLevel') ? parseInt(el.value, 10) : el.value;
     save();
     if (k === 'packCacheLimitMb' && wrap._refreshCacheLine) wrap._refreshCacheLine();
    };
   }
  });
 }

 if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', buildModal);
 } else {
  buildModal();
}

 window.GLS_SETTINGS = {
  state,
  DEFAULTS,
  save,
  toggle: togglePanel,
  effectiveFps() {
   return (state.batterySaver || state.projectorMode) ? 30 : (state.fpsMode || 60);
  },
  effectiveDetail() {
   return (state.batterySaver || state.projectorMode) ? 'low' : (state.gfxDetail || 'high');
  }
 };
})();
