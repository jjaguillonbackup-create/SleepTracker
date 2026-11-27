// Almacenamiento local con versión de esquema. Para cambiar la forma de los datos:
// sube SCHEMA y agrega MIGRATIONS[versionAnterior] = datos => datosNuevos.
const KEY = 'sueno:data';
export const SCHEMA = 1;
const MIGRATIONS = {};

const defaults = () => ({
  v: SCHEMA,
  entries: [],   // { id, bed, wake, lat, q }  (ms epoch, minutos, 1-5)
  live: null,    // { bed, lat } mientras duermes
  settings: {
    age: 25, wake: '06:30', lat: 15, tgt: 0, theme: 'auto',
    alarm: { on: false, days: [2, 3, 4, 5, 6], ramp: 120, snooze: 10, sound: 'amanecer', water: true },
    bedRem: { on: false, before: 30 }
  }
});

function merge(base, extra) {
  for (const k in extra) {
    const v = extra[k];
    base[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(base[k] || {}, v) : v;
  }
  return base;
}

function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* sin datos */ }
  d = d || defaults();
  while ((d.v || 1) < SCHEMA) d = MIGRATIONS[d.v || 1](d);
  d.settings = merge(defaults().settings, d.settings || {});
  d.entries = d.entries || [];
  return d;
}

export const state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* almacenamiento lleno o bloqueado */ }
}

export function addEntry(e) {
  const d = Math.round((e.wake - e.bed) / 60000 - e.lat);
  if (d < 30 || d > 1200) return 0;
  e.id = Date.now();
  state.entries.push(e);
  save();
  return e.id;
}

export function importData(o) {
  if (!o || !Array.isArray(o.entries)) throw new Error('formato');
  state.entries = o.entries.filter(e => e && e.bed && e.wake && e.lat >= 0);
  state.settings = merge(defaults().settings, o.settings || {});
  save();
}

export function wipeData() {
  const d = defaults();
  state.entries = d.entries; state.live = null; state.settings = d.settings;
  save();
}
