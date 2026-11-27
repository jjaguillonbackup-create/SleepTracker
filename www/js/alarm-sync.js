import { state } from './store.js';
import { native } from './native.js';
import { bedMinutes, mm } from './core.js';

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

/** Deja las alarmas nativas iguales a los ajustes (id 1 = despertar, id 2 = recordatorio de dormir). */
export async function syncAlarms() {
  if (!native.available) return;
  const s = state.settings, a = s.alarm, [h, m] = s.wake.split(':').map(Number);
  if (a.on) {
    await native.call('schedule', { id: 1, kind: 'wake', hour: h, minute: m, days: a.days, ramp: a.ramp,
      snooze: a.snooze, sound: a.sound, water: a.water, title: 'Hora de despertar', body: 'Buenos días' });
  } else await native.call('cancel', { id: 1 });

  if (s.bedRem.on) {
    const bm = bedMinutes(), t = (((bm - s.bedRem.before) % 1440) + 1440) % 1440;
    await native.call('schedule', { id: 2, kind: 'notify', hour: Math.floor(t / 60), minute: t % 60, days: ALL_DAYS,
      title: 'Prepárate para dormir', body: 'Tu hora ideal de acostarte es a las ' + mm(bm) + '.' });
  } else await native.call('cancel', { id: 2 });
}
