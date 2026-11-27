import { state, save } from '../store.js';
import { card, fm, ck, pad, dur, sorted, DN, Q } from '../core.js';

export default {
  id: 'history', icon: '🗓', label: 'Historial', order: 3,

  render() {
    const L = sorted();
    if (!L.length) return card('<p class="mu">Todavía no hay noches registradas.</p>');
    return `<h3>Historial (${L.length} noches)</h3>` + L.map(e => {
      const x = new Date(e.wake);
      return `<div class="row"><div><b>${DN[x.getDay()]} ${pad(x.getDate())}/${pad(x.getMonth() + 1)}</b><div class="mu">${ck(e.bed)} a ${ck(e.wake)}, dormiste tras ${e.lat} min</div></div><div class="r"><b>${fm(dur(e))}</b><div>${e.q ? Q[e.q - 1] : ''}</div></div><button class="x" data-act="history.del" data-id="${e.id}" aria-label="Borrar noche">✕</button></div>`;
    }).join('');
  },

  actions: {
    del(ctx, el) {
      state.entries = state.entries.filter(e => e.id !== +el.dataset.id);
      save(); ctx.sync(); ctx.render();
    }
  }
};
