import { state, importData, wipeData } from '../store.js';
import { $, card, opts } from '../core.js';

let wipeArm = false;
const set = (k, t) => `data-chg="core.set" data-k="${k}" ${t ? `data-t="${t}"` : ''}`;

export default {
  id: 'settings', icon: '⚙️', label: 'Ajustes', order: 5,

  render() {
    const s = state.settings;
    return card(`<h3>Para tu recomendación</h3>
      <label>Edad<input type="number" min="5" max="100" value="${s.age}" ${set('age', 'num')}></label>
      <label>Hora a la que sueles despertar<input type="time" value="${s.wake}" ${set('wake')}></label>
      <label>Minutos que tardas en dormirte<input type="number" min="0" max="180" value="${s.lat}" ${set('lat', 'num')}></label>
      <label>Meta propia de horas (0 = usar la recomendada)<input type="number" step="0.25" min="0" max="12" value="${s.tgt}" ${set('tgt', 'num')}></label>
      <label>Tema<select ${set('theme')}>${opts([['auto', 'Automático'], ['dark', 'Oscuro'], ['light', 'Claro']], s.theme)}</select></label>`) +
      card(`<h3>Tus datos</h3><p class="mu">Se guardan solo en este dispositivo. Exporta de vez en cuando como respaldo.</p>
      <textarea id="io" rows="4" placeholder="Aquí aparece el texto exportado, o pega uno para importar"></textarea>
      <button class="ghost" data-act="settings.export">Exportar</button>
      <button class="ghost" data-act="settings.import">Importar</button>
      <button class="ghost danger" data-act="settings.wipe">${wipeArm ? 'Toca otra vez para borrar todo' : 'Borrar todo'}</button>`);
  },

  actions: {
    export() { $('#io').value = JSON.stringify(state); },
    import(ctx) {
      try { importData(JSON.parse($('#io').value)); ctx.toast('Datos importados ✓'); ctx.sync(); }
      catch (e) { ctx.toast('No se pudo importar: el texto no tiene el formato esperado.'); }
      ctx.render();
    },
    wipe(ctx) {
      if (!wipeArm) { wipeArm = true; return ctx.render(); }
      wipeArm = false; wipeData(); ctx.toast('Datos borrados'); ctx.sync(); ctx.render();
    }
  }
};
