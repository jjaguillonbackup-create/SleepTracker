import { state, save, addEntry } from '../store.js';
import { $, Q, card, fm, hh, ck, mm, dur, sorted, rec, target, bedMinutes, pad } from '../core.js';

let rate = null;

/** Cierra la sesión de sueño en curso con la hora de despertar indicada. */
export function finishAt(ctx, wake) {
  const l = state.live;
  if (!l) return;
  const id = addEntry({ bed: l.bed, wake: wake <= l.bed ? Date.now() : wake, lat: l.lat, q: null });
  if (id) { state.live = null; save(); rate = id; ctx.toast('Noche guardada ✓'); ctx.sync(); }
  else ctx.toast('La duración calculada no parece válida. Revisa las horas.');
  ctx.render();
}

export default {
  id: 'today', icon: '🌙', label: 'Hoy', order: 1,

  render() {
    const s = state.settings, r = rec(), T = target(), l = state.live;
    let h = '';
    if (rate) h += card(`<h3>¿Cómo despertaste?</h3><div class="q">${Q.map((e, i) => `<button data-act="today.rate" data-q="${i + 1}" aria-label="${i + 1} de 5">${e}</button>`).join('')}</div><button class="ghost" data-act="today.skip">Omitir</button>`);
    if (l) {
      h += card(`<h3>😴 Durmiendo</h3><p class="mu">Te acostaste a las ${ck(l.bed)}. Se descuentan ${l.lat} min para quedarte dormido.</p><p class="big sm" id="el">${fm((Date.now() - l.bed) / 60000)}</p><label>Hora en que sonó la alarma<input type="time" id="lw" value="${ck(Date.now())}"></label><button class="pri" data-act="today.finish">☀️ Desperté</button><button class="ghost" data-act="today.cancel">Cancelar registro</button>`);
    } else {
      h += card(`<button class="pri" style="margin-top:0" data-act="today.start">🌙 Me acosté a dormir</button><p class="mu">Se asume que tardas ${s.lat} min en dormirte (cámbialo en Ajustes). Si usas la alarma de la app, al detenerla se registra solo tu despertar.</p>`);
    }
    h += card(`<p class="mu">Horas recomendadas para ti</p><div class="big">${hh(T)}</div><p class="mu">Rango saludable: ${r.lo} a ${r.hi} h. ${s.tgt > 0 ? 'Meta fijada por ti en Ajustes.' : r.t}</p><p>Para despertar a las <b>${s.wake}</b>, acuéstate a las <b>${mm(bedMinutes())}</b> (incluye ${s.lat} min para dormirte).</p>`);
    if (state.entries.length) {
      const last = sorted()[0], d = dur(last), x = d - T * 60;
      h += card(`<p class="mu">Última noche</p><div class="tv">${fm(d)} ${last.q ? Q[last.q - 1] : ''}</div><p class="mu" style="color:var(${x >= -30 ? '--ok' : '--bad'})">${x >= 0 ? '+' : '−'}${fm(x)} frente a tu meta</p>`);
    }
    const td = new Date(), ds = td.getFullYear() + '-' + pad(td.getMonth() + 1) + '-' + pad(td.getDate());
    h += `<details class="card"><summary>✍️ Registrar una noche manualmente</summary><label>Fecha en que despertaste<input type="date" id="md" value="${ds}"></label><label>Hora en que te acostaste<input type="time" id="mb" value="23:00"></label><label>Hora de la alarma<input type="time" id="mw" value="${s.wake}"></label><label>Minutos para dormirte<input type="number" id="ml" value="${s.lat}" min="0" max="180"></label><label>¿Cómo despertaste?<select id="mq"><option value="">Sin calificar</option>${Q.map((e, i) => `<option value="${i + 1}">${e} ${i + 1} de 5</option>`).join('')}</select></label><button class="pri" data-act="today.manual">Guardar noche</button></details>`;
    return h;
  },

  actions: {
    start(ctx) { state.live = { bed: Date.now(), lat: +state.settings.lat }; save(); ctx.render(); },
    cancel(ctx) { state.live = null; save(); ctx.render(); },
    finish(ctx) {
      const [h, m] = ($('#lw')?.value || '').split(':').map(Number), d = new Date();
      if (!isNaN(h)) { d.setHours(h, m, 0, 0); if (d > Date.now() + 60000) d.setDate(d.getDate() - 1); }
      finishAt(ctx, +d);
    },
    manual(ctx) {
      const ds = $('#md').value, w = $('#mw').value, b = $('#mb').value;
      if (!ds || !w || !b) { ctx.toast('Completa la fecha y las dos horas.'); return ctx.render(); }
      const wk = new Date(ds + 'T' + w + ':00'), bd = new Date(ds + 'T' + b + ':00');
      if (bd >= wk) bd.setDate(bd.getDate() - 1);
      const id = addEntry({ bed: +bd, wake: +wk, lat: +$('#ml').value || 0, q: +$('#mq').value || null });
      ctx.toast(id ? 'Noche guardada ✓' : 'La duración calculada no parece válida. Revisa las horas.');
      if (id) ctx.sync();
      ctx.render();
    },
    rate(ctx, el) {
      const e = state.entries.find(x => x.id === rate);
      if (e) { e.q = +el.dataset.q; save(); ctx.sync(); }
      rate = null; ctx.render();
    },
    skip(ctx) { rate = null; ctx.render(); }
  }
};
