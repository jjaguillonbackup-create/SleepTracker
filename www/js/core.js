import { state } from './store.js';

export const $ = s => document.querySelector(s);
export const DN = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const D = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
export const Q = ['😫', '😕', '😐', '🙂', '🤩'];
export const pad = n => String(n).padStart(2, '0');
export const fm = m => { m = Math.round(Math.abs(m)); return Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm'; };
export const hh = h => fm(h * 60);
export const ck = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const mm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
export const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
export const dur = e => Math.round((e.wake - e.bed) / 60000 - e.lat);
export const sorted = () => [...state.entries].sort((a, b) => b.wake - a.wake);
export const card = h => `<section class="card">${h}</section>`;
export const tile = (l, v, s) => `<div class="card"><div class="tl">${l}</div><div class="tv">${v}</div><div class="tl">${s}</div></div>`;
export const opts = (list, cur) => list.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('');

export const range = () => { const a = +state.settings.age; return a < 14 ? [9, 11] : a < 18 ? [8, 10] : a < 65 ? [7, 9] : [7, 8]; };

/** Horas recomendadas: por edad, ajustadas con tus noches en que despertaste bien. */
export function rec() {
  const [lo, hi] = range(), b = (lo + hi) / 2;
  const g = state.entries.filter(e => e.q >= 4 && dur(e) >= 240 && dur(e) <= 720);
  let h = b, t = 'Estimación según tu edad. Califica cómo despiertas y se ajusta a tus datos.';
  if (g.length >= 3) {
    const p = avg(g.map(dur)) / 60;
    h = Math.min(hi, Math.max(lo, .6 * p + .4 * b));
    t = 'Ajustada con tus ' + g.length + ' noches en que despertaste bien (4 o 5 de 5).';
  }
  return { h: Math.round(h * 4) / 4, lo, hi, t };
}
export const target = () => state.settings.tgt > 0 ? +state.settings.tgt : rec().h;

/** Hora ideal de acostarse, en minutos desde la medianoche. */
export function bedMinutes() {
  const [h, m] = state.settings.wake.split(':').map(Number);
  return h * 60 + m - target() * 60 - state.settings.lat;
}

export function chart() {
  const L = sorted().slice(0, 14).reverse(), T = target(), W = 340, H = 170, bt = 22, tp = 16;
  const n = Math.max(L.length, 7), sl = W / n, bw = sl * .62;
  const mx = Math.max(10, ...L.map(e => dur(e) / 60));
  const y = h => H - bt - (h / mx) * (H - bt - tp);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Horas dormidas por noche">`;
  L.forEach((e, i) => {
    const h = dur(e) / 60, x = i * sl + (sl - bw) / 2, ok = h >= T - .5;
    s += `<rect x="${x}" y="${y(h)}" width="${bw}" height="${H - bt - y(h)}" rx="5" style="fill:var(${ok ? '--ac' : '--ac2'});opacity:${ok ? 1 : .6}"/>` +
      `<text x="${x + bw / 2}" y="${y(h) - 4}" text-anchor="middle" font-size="9" style="fill:var(--mu)">${h.toFixed(1)}</text>` +
      `<text x="${x + bw / 2}" y="${H - 7}" text-anchor="middle" font-size="10" style="fill:var(--mu)">${D[new Date(e.wake).getDay()]}</text>`;
  });
  return s + `<line x1="0" x2="${W}" y1="${y(T)}" y2="${y(T)}" stroke-dasharray="5 4" stroke-width="1.5" style="stroke:var(--ok)"/></svg>`;
}
