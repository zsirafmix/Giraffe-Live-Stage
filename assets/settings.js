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
  batterySaver: false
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
  if (open) {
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
     <label class="range"><span>Mozgás intenzitása</span><input type="range" min="0.3" max="1.8" step="0.1" data-k="motionIntensity"></label>
     <label class="range"><span>Humor szintje</span><input type="range" min="0" max="2" step="0.2" data-k="humorLevel"></label>
     <label class="range"><span>Állatok gyakorisága</span><input type="range" min="0" max="2" step="0.2" data-k="animalFreq"></label>
     <label class="range"><span>Őrült események</span><input type="range" min="0" max="2" step="0.2" data-k="eventFreq"></label>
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
    </div>
    <small id="bandInfoLine" style="display:block;margin-top:8px;color:#adb3c6"></small>
   </div>`;
  document.body.appendChild(wrap);

  wrap.addEventListener('click', e => {
   if (e.target === wrap) togglePanel(false);
  });
  wrap.querySelector('#closeSetBtn').onclick = () => togglePanel(false);
  wrap.querySelector('#syncDbBtn').onclick = () => {
   if (window.Native && window.Native.syncBands) window.Native.syncBands(true);
  };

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
     state[k] = k === 'fpsMode' ? parseInt(el.value, 10) : el.value;
     save();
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
