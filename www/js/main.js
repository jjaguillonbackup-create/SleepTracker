import { state, save } from './store.js';
import { native } from './native.js';
import { syncAlarms } from './alarm-sync.js';
import features from './features/index.js';
import { finishAt } from './features/today.js';
import { $, fm } from './core.js';

let cur = 'today', msg = '', ringing = false;

const ctx = {
  state, save, features,
  toast: t => { msg = t; },
  sync: () => syncAlarms().catch(console.error),
  render,
  go: id => { cur = id; render(); scrollTo(0, 0); },
  set() { save(); applyTheme(); ctx.sync(); render(); }
};

// Acciones: cada función de feature.actions queda disponible como "idFeature.accion".
const actions = {};
features.forEach(f => Object.entries(f.actions || {}).forEach(([k, fn]) => { actions[f.id + '.' + k] = fn; }));
actions['core.go'] = (c, el) => c.go(el.dataset.id);
actions['core.set'] = (c, el) => {
  const k = el.dataset.k.split('.'), last = k.pop();
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.dataset.t === 'num') v = +v || 0; else if (v === '') return;
  let o = state.settings;
  k.forEach(p => { o = o[p]; });
  o[last] = v;
  c.set();
};
actions['core.stop'] = async () => { ringing = false; await native.call('stop'); setTimeout(refresh, 700); render(); };
actions['core.snooze'] = async () => { ringing = false; await native.call('snooze'); render(); };

function run(name, el) {
  try {
    const r = actions[name] && actions[name](ctx, el);
    if (r && r.catch) r.catch(console.error);
  } catch (e) { console.error(e); }
}
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (t) run(t.dataset.act, t); });
document.addEventListener('change', e => { const t = e.target.closest('[data-chg]'); if (t) run(t.dataset.chg, t); });

function applyTheme() {
  const t = state.settings.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
}

function ringCard() {
  return `<section class="card"><h3>⏰ Está sonando la alarma</h3><button class="pri" data-act="core.stop">Detener</button><button class="ghost" data-act="core.snooze">Posponer ${state.settings.alarm.snooze} min</button></section>`;
}

function render() {
  const f = features.find(x => x.id === cur);
  $('#app').innerHTML = '<h1>Sueño</h1>' + (msg ? `<p class="msg">${msg}</p>` : '') + (ringing ? ringCard() : '') + f.render(ctx);
  msg = '';
  $('#nav').innerHTML = features.map(x => `<button class="${x.id === cur ? 'on' : ''}" data-act="core.go" data-id="${x.id}"><span>${x.icon}</span>${x.label}</button>`).join('');
  if (f.after) f.after(ctx);
}

/** Al abrir o volver a la app: ¿está sonando la alarma? ¿la detuvieron desde la notificación? */
async function refresh() {
  if (!native.available) return;
  ringing = (await native.call('getRinging')).ringing === true;
  const s = await native.call('consumeStopped');
  if (s.at > 0 && state.live && s.at > state.live.bed) { finishAt(ctx, s.at); return; }
  render();
}

setInterval(() => { const e = $('#el'); if (e && state.live) e.textContent = fm((Date.now() - state.live.bed) / 60000); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

applyTheme();
render();
ctx.sync();
refresh();
