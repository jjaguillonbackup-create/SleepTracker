// Puente con el código nativo de Android (alarmas y notificaciones).
// En el navegador `available` es false y las llamadas no hacen nada.
const cap = window.Capacitor;
const plugin = cap && cap.isNativePlatform && cap.isNativePlatform() ? cap.registerPlugin('SleepAlarm') : null;

export const native = {
  available: !!plugin,
  call: (method, args) => plugin ? plugin[method](args || {}) : Promise.resolve({})
};
