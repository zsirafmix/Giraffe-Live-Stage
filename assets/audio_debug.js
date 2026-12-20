(() => {
 let panel = null, canvas = null, ctx = null, infoEl = null;
 let enabled = false, lastDrawMs = 0, fpsSmooth = 60;
 const MAX_LOG = 600;
 const logBuf = [];
 let rawAudioCapture = false; // Always OFF by default

 function ensurePanel() {
  if (panel || typeof document === 'undefined') return;
  panel = document.createElement('div');
  panel.id = 'audioDebugPanel';
  panel.style.cssText = 'display:none;position:fixed;right:10px;bottom:10px;z-index:80;width:330px;max-width:94vw;background:#0e111ae8;border:1px solid #ff795488;border-radius:12px;padding:10px;color:#f4f6fb;font:11px/1.35 monospace;pointer-events:auto;box-shadow:0 8px 24px #0008';
  panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><strong style="color:#ffba67">AUDIO INTELLIGENCE DEBUG</strong><div><button type="button" id="expAudioJson" style="padding:2px 6px;min-height:auto;font-size:10px;border-radius:5px;margin-right:4px">JSON</button><button type="button" id="expAudioCsv" style="padding:2px 6px;min-height:auto;font-size:10px;border-radius:5px;margin-right:4px">CSV</button><button type="button" id="closeAudioDbg" style="padding:2px 7px;min-height:auto;font-size:11px;border-radius:6px">✕</button></div></div><canvas width="310" height="64" style="width:100%;height:64px;background:#07090f;border-radius:6px;margin-bottom:6px"></canvas><pre id="audioDbgText" style="margin:0;white-space:pre-wrap;font-size:10.5px"></pre>';
  document.body.appendChild(panel);
  canvas = panel.querySelector('canvas');
  ctx = canvas.getContext('2d');
  infoEl = panel.querySelector('#audioDbgText');
  const closeBtn = panel.querySelector('#closeAudioDbg');
  if (closeBtn) closeBtn.onclick = () => setEnabled(false);
  const jBtn = panel.querySelector('#expAudioJson');
  if (jBtn) jBtn.onclick = () => downloadText('audio-debug.json', exportJson(), 'application/json');
  const cBtn = panel.querySelector('#expAudioCsv');
  if (cBtn) cBtn.onclick = () => downloadText('audio-debug.csv', exportCsv(), 'text/csv');
 }

 function downloadText(name, text, mime) {
  try {
   const a = document.createElement('a');
   a.href = URL.createObjectURL(new Blob([text], { type: mime }));
   a.download = name;
   document.body.appendChild(a);
   a.click();
   a.remove();
  } catch (e) {}
 }

 function exportJson() {
  return JSON.stringify({ rawAudioCapture, entries: logBuf }, null, 2);
 }

 function exportCsv() {
  const cols = ['ts', 'mode', 'profile', 'fps', 'cpuMs', 'bpm', 'bpmConf', 'section', 'kick', 'snare', 'hihat', 'guitar', 'bass', 'drums', 'vocals'];
  const lines = [cols.join(',')];
  for (const r of logBuf) lines.push(cols.map(c => r[c]).join(','));
  return lines.join('\n');
 }

 function setEnabled(v) {
  enabled = Boolean(v);
  ensurePanel();
  if (panel) panel.style.display = enabled ? 'block' : 'none';
  if (window.GLS_SETTINGS && window.GLS_SETTINGS.state) {
   window.GLS_SETTINGS.state.audioDebug = enabled;
  }
 }

 function update(intel, features, analysisMs) {
  if (!enabled) return;
  ensurePanel();
  const now = performance.now();
  if (lastDrawMs) {
   const instFps = 1000 / Math.max(1, now - lastDrawMs);
   fpsSmooth += (instFps - fpsSmooth) * 0.15;
  }
  lastDrawMs = now;
  if (ctx && features && features.bands) {
   ctx.fillStyle = '#07090f';
   ctx.fillRect(0, 0, 310, 64);
   const bw = 310 / 9;
   for (let i = 0; i < 9; i++) {
    const h = Math.max(2, Math.min(60, features.bands[i] * 58));
    ctx.fillStyle = i < 2 ? '#fa604e' : i < 6 ? '#f5ba40' : '#47d3bb';
    ctx.fillRect(i * bw + 3, 62 - h, bw - 6, h);
   }
   // Beat phase indicator bar
   ctx.fillStyle = '#a088ff';
   ctx.fillRect(0, 0, Math.round((intel.beatPhase || 0) * 310), 3);
  }
  if (infoEl && intel) {
   if (intel) {
    logBuf.push({
     ts: Number((intel.timestamp || 0).toFixed(3)),
     mode: intel.analysisMode,
     profile: intel.profile,
     fps: Math.round(fpsSmooth),
     cpuMs: Number(analysisMs.toFixed(2)),
     bpm: intel.bpm,
     bpmConf: Number(intel.bpmConfidence.toFixed(2)),
     section: intel.section,
     kick: Number(intel.drums.kick.toFixed(2)),
     snare: Number(intel.drums.snare.toFixed(2)),
     hihat: Number(intel.drums.hihat.toFixed(2)),
     guitar: Number(intel.instruments.guitar.toFixed(2)),
     bass: Number(intel.instruments.bass.toFixed(2)),
     drums: Number(intel.instruments.drums.toFixed(2)),
     vocals: Number(intel.instruments.vocals.toFixed(2))
    });
    if (logBuf.length > MAX_LOG) logBuf.shift();
   }
   const mem = (performance && performance.memory && performance.memory.usedJSHeapSize)
    ? Math.round(performance.memory.usedJSHeapSize / (1024 * 1024)) + ' MB'
    : 'n/a';
   infoEl.textContent =
    `Mode: ${intel.analysisMode} | Profile: ${intel.profile} (${intel.analysisRateHz || 0}Hz) | FPS: ${Math.round(fpsSmooth)}\n` +
    `BPM: ${intel.bpm} (conf ${(intel.bpmConfidence * 100).toFixed(0)}%, amb ${((intel.tempoAmbiguity || 0) * 100).toFixed(0)}%) | Phase: ${intel.beatPhase.toFixed(2)}\n` +
    `Cand: ${(intel.bpmCandidates || []).slice(0, 3).map(c => c.bpm + ':' + c.score).join(' ')}\n` +
    `Music: ${(intel.musicProbability * 100).toFixed(0)}% | Speech: ${(intel.speechProbability * 100).toFixed(0)}% | Vocal: ${(intel.vocalProbability * 100).toFixed(0)}%\n` +
    `Section: ${intel.section} (${(intel.sectionConfidence * 100).toFixed(0)}%) | Solo: ${intel.soloInstrument || '-'}\n` +
    `Drums K:${intel.drums.kick.toFixed(2)} S:${intel.drums.snare.toFixed(2)} H:${intel.drums.hihat.toFixed(2)}\n` +
    `Inst G:${intel.instruments.guitar.toFixed(2)} B:${intel.instruments.bass.toFixed(2)} D:${intel.instruments.drums.toFixed(2)} K:${intel.instruments.keyboard.toFixed(2)}\n` +
    `CPU: ${analysisMs.toFixed(2)} ms | Mem: ${mem}`;
  }
 }

 if (typeof document !== 'undefined') {
  document.addEventListener('keydown', e => {
   if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
    e.preventDefault();
    setEnabled(!enabled);
   }
  });
 }

 window.GLS_AUDIO_DEBUG = {
  setEnabled,
  isEnabled: () => enabled,
  update,
  exportJson,
  exportCsv,
  getLogCount: () => logBuf.length
 };
})();
