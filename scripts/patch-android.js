// Se ejecuta después de `npx cap add android`: copia el código nativo (alarmas),
// declara permisos/componentes en el manifiesto y configura firma y versión.
const fs = require('fs'), path = require('path');
const pkgId = 'app.sueno.tracker';
const main = 'android/app/src/main';
const jdir = path.join(main, 'java', ...pkgId.split('.'));
const copy = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from)) fs.copyFileSync(path.join(from, f), path.join(to, f)); };
copy('native/java', jdir);               // sobrescribe MainActivity y agrega el plugin
copy('native/raw', path.join(main, 'res/raw'));

const mf = path.join(main, 'AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
if (!m.includes('AlarmService')) {
  const perms = ['POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'USE_FULL_SCREEN_INTENT', 'FOREGROUND_SERVICE',
    'FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'WAKE_LOCK', 'RECEIVE_BOOT_COMPLETED', 'VIBRATE']
    .map(p => `    <uses-permission android:name="android.permission.${p}" />`).join('\n');
  const comps = `        <receiver android:name=".AlarmReceiver" android:exported="false" />
        <receiver android:name=".BootReceiver" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
        <service android:name=".AlarmService" android:exported="false" android:foregroundServiceType="mediaPlayback" />`;
  m = m.replace('<application', perms + '\n    <application').replace('</application>', comps + '\n    </application>');
  fs.writeFileSync(mf, m);
}

const gf = 'android/app/build.gradle';
let g = fs.readFileSync(gf, 'utf8');
const ver = require('../package.json').version;
g = g.replace(/versionCode\s+\d+/, `versionCode ${process.env.VERSION_CODE || 1}`).replace(/versionName\s+"[^"]*"/, `versionName "${ver}"`);
if (!g.includes('KEYSTORE_FILE')) {
  g = g.replace(/buildTypes\s*\{\s*release\s*\{/, `signingConfigs {
        release {
            if (System.getenv("KEYSTORE_FILE")) {
                storeFile file(System.getenv("KEYSTORE_FILE"))
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            if (System.getenv("KEYSTORE_FILE")) { signingConfig signingConfigs.release }`);
}
fs.writeFileSync(gf, g);
console.log('Android parchado.');
