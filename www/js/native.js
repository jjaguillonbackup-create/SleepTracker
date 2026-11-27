// Puente con el código nativo de Android (alarmas y notificaciones).
// En el navegador `available` es false y las llamadas no hacen nada.
let plugin = null;
try {
  const cap = window.Capacitor;
  if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
    plugin = (cap.Plugins && cap.Plugins.SleepAlarm) ||
      (typeof cap.registerPlugin === 'function' ? cap.registerPlugin('SleepAlarm') : null);
  }
} catch (e) {
  console.error('Plugin de alarmas no disponible', e);
}

export const native = {
  available: !!plugin,
  call: (method, args) => {
    try {
      return plugin && typeof plugin[method] === 'function' ? Promise.resolve(plugin[method](args || {})) : Promise.resolve({});
    } catch (e) {
      return Promise.resolve({});
    }
  }
};
