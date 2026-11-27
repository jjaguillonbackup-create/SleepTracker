import { state } from '../store.js';
import { native } from '../native.js';
import { $, card, opts, mm, bedMinutes } from '../core.js';

const DAYS = [['L', 2], ['M', 3], ['X', 4], ['J', 5], ['V', 6], ['S', 7], ['D', 1]];
const set = (k, t) => `data-chg="core.set" data-k="${k}" ${t ? `data-t="${t}"` : ''}`;

export default {
  id: 'alarms', icon: '⏰', label: 'Alarmas', order: 4,

  render() {
    const s = state.settings, a = s.alarm, b = s.bedRem;
    let h = '';
    if (!native.available) h += card('<h3>Solo en la app de Android</h3><p class="mu">Las alarmas y notificaciones funcionan en la app instalada. Aquí puedes dejar la configuración lista.</p>');
    h += card(`<h3>⏰ Alarma de despertar</h3>
      <label class="sw"><span>Activada a las <b>${s.wake}</b></span><input type="checkbox" ${set('alarm.on')} ${a.on ? 'checked' : ''}></label>
      <p class="mu">La hora se cambia en Ajustes (hora a la que sueles despertar).</p>
      <div class="chips">${DAYS.map(([l, v]) => `<button class="${a.days.includes(v) ? 'on' : ''}" data-act="alarms.day" data-d="${v}">${l}</button>`).join('')}</div>
      <p class="mu">Sin días marcados, suena solo la próxima vez.</p>
      <label>Subir el volumen durante<select ${set('alarm.ramp', 'num')}>${opts([[30, '30 segundos'], [60, '1 minuto'], [120, '2 minutos'], [300, '5 minutos']], a.ramp)}</select></label>
      <label>Sonido<select ${set('alarm.sound')}>${opts([['amanecer', 'Amanecer (campanillas suaves)'], ['olas', 'Olas'], ['calma', 'Calma (tonos largos)']], a.sound)}</select></label>
      <label>Posponer<select ${set('alarm.snooze', 'num')}>${opts([[5, '5 minutos'], [10, '10 minutos'], [15, '15 minutos']], a.snooze)}</select></label>
      <label class="sw"><span>Recordar tomar agua al despertar</span><input type="checkbox" ${set('alarm.water')} ${a.water ? 'checked' : ''}></label>`);
    h += card(`<h3>🌙 Recordatorio para dormir</h3>
      <label class="sw"><span>Avisarme antes de mi hora ideal (${mm(bedMinutes())})</span><input type="checkbox" ${set('bedRem.on')} ${b.on ? 'checked' : ''}></label>
      <label>Anticipación<select ${set('bedRem.before', 'num')}>${opts([[15, '15 minutos'], [30, '30 minutos'], [60, '1 hora']], b.before)}</select></label>`);
    if (native.available) h += card(`<h3>Permisos</h3><div id="exw"></div>
      <p class="mu">Para que la alarma suene siempre, activa estos tres permisos una vez.</p>
      <button class="ghost" data-act="alarms.perm">Permitir notificaciones</button>
      <button class="ghost" data-act="alarms.exact">Permitir alarmas exactas</button>
      <button class="ghost" data-act="alarms.battery">Quitar ahorro de batería</button>
      <button class="ghost" data-act="alarms.test">Probar alarma en 5 s</button>
      <p class="mu">El volumen sigue al volumen de alarma del teléfono.</p>`);
    return h;
  },

  after() {
    if (!native.available) return;
    native.call('canExact').then(r => {
      if (r.exact === false && $('#exw')) $('#exw').innerHTML = '<p class="warn">Falta el permiso de alarmas exactas: sin él la alarma puede retrasarse.</p>';
    });
  },

  actions: {
    day(ctx, el) {
      const d = +el.dataset.d, a = state.settings.alarm;
      a.days = a.days.includes(d) ? a.days.filter(x => x !== d) : [...a.days, d];
      ctx.set(); // guarda, sincroniza y redibuja
    },
    perm() { return native.call('requestPermissions'); },
    exact() { return native.call('openExactSettings'); },
    battery() { return native.call('openBatterySettings'); },
    async test(ctx) {
      const a = state.settings.alarm;
      await native.call('schedule', { id: 99, kind: 'wake', at: Date.now() + 5000, ramp: 10, snooze: a.snooze,
        sound: a.sound, water: a.water, title: 'Prueba de alarma', body: 'Así sonará tu despertar' });
      ctx.toast('Sonará en 5 segundos. Bloquea la pantalla para probarla.');
      ctx.render();
    }
  }
};
