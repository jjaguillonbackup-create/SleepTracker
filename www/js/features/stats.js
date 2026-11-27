import { state } from '../store.js';
import { card, tile, fm, hh, mm, avg, dur, sorted, target, chart } from '../core.js';

// Otras funciones pueden aportar lecturas con `insights(ctx) { return ['texto'] }`.
export default {
  id: 'stats', icon: '📊', label: 'Análisis', order: 2,

  render(ctx) {
    const L = sorted();
    if (L.length < 2) return card('<h3>Aún faltan datos</h3><p class="mu">Registra al menos 2 noches para ver promedios, tendencia y deuda de sueño.</p>');
    const T = target() * 60, l7 = L.slice(0, 7), p7 = L.slice(7, 14), now = Date.now();
    const l30 = L.filter(e => now - e.wake <= 2592e6);
    const a7 = avg(l7.map(dur)), a30 = avg(l30.map(dur)), debt = l7.reduce((s, e) => s + T - dur(e), 0);
    const tr = p7.length >= 3 ? a7 - avg(p7.map(dur)) : null;
    const bt = L.map(e => { const x = new Date(e.bed), m = x.getHours() * 60 + x.getMinutes(); return m < 720 ? m + 1440 : m; });
    const mb = avg(bt), sd = Math.sqrt(avg(bt.map(m => (m - mb) ** 2)));
    const wt = L.map(e => { const x = new Date(e.wake); return x.getHours() * 60 + x.getMinutes(); });
    const isWe = e => [0, 6].includes(new Date(e.wake).getDay());
    const we = L.filter(isWe).map(dur), wd = L.filter(e => !isWe(e)).map(dur);
    const good = L.filter(e => e.q >= 4).map(dur), bad = L.filter(e => e.q && e.q <= 2).map(dur);

    let h = '<div class="grid">' +
      tile('Promedio, 7 noches', fm(a7), a7 >= T ? 'Cumples tu meta' : 'Te faltan ' + fm(T - a7) + ' por noche') +
      tile('Promedio, 30 días', fm(a30), l30.length + ' noches') +
      tile('Deuda, 7 noches', (debt > 0 ? '−' : '+') + fm(debt), 'frente a ' + hh(T / 60) + ' por noche') +
      tile('Tendencia', tr == null ? 'Sin datos' : (tr >= 0 ? '▲ ' : '▼ ') + fm(tr), 'frente a las 7 noches previas') +
      tile('Regularidad', '±' + Math.round(sd) + ' min', sd < 30 ? 'Muy regular al acostarte' : sd < 60 ? 'Aceptable al acostarte' : 'Irregular al acostarte') +
      tile('Horario medio', mm(mb) + ' a ' + mm(avg(wt)), 'acostarte y despertar') + '</div>';
    h += card('<h3>Últimas 14 noches</h3><p class="mu">La línea verde es tu meta. Las barras claras quedaron por debajo.</p>' + chart());

    const tips = [];
    if (we.length && wd.length) tips.push('Entre semana duermes ' + fm(avg(wd)) + ' y en fin de semana ' + fm(avg(we)) + '.');
    if (good.length && bad.length) tips.push('Cuando despiertas bien (4 o 5) duermes en promedio ' + fm(avg(good)) + '; cuando despiertas mal (1 o 2), ' + fm(avg(bad)) + '.');
    if (debt > 120) tips.push('Llevas ' + fm(debt) + ' de deuda esta semana: prueba acostarte 30 min antes los próximos días.');
    if (sd >= 60) tips.push('Tu hora de acostarte varía mucho. Un horario fijo suele ayudar más que dormir más.');
    ctx.features.forEach(f => { if (f.insights) tips.push(...f.insights(ctx)); });
    if (!tips.length) tips.push('Vas bien. Sigue registrando para afinar tu recomendación.');
    return h + card('<h3>Lectura de tus datos</h3><ul>' + tips.map(t => '<li>' + t + '</li>').join('') + '</ul>');
  }
};
