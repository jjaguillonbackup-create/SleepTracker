// Para agregar una función: crea features/mi-funcion.js (ver README) e impórtala aquí.
import today from './today.js';
import stats from './stats.js';
import history from './history.js';
import alarms from './alarms.js';
import settings from './settings.js';

export default [today, stats, history, alarms, settings].sort((a, b) => a.order - b.order);
