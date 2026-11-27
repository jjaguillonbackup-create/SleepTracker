package app.sueno.tracker;

import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;

/** Reproduce el sonido de despertar subiendo el volumen poco a poco. */
public class AlarmService extends Service {
    static final String START = "app.sueno.tracker.START";
    static final String STOP = "app.sueno.tracker.STOP";
    static final String SNOOZE = "app.sueno.tracker.SNOOZE";
    static volatile boolean running = false;

    MediaPlayer mp;
    JSONObject alarm;
    long t0;
    int ramp = 120;
    final Handler h = new Handler(Looper.getMainLooper());
    final Runnable tick = new Runnable() {
        @Override public void run() {
            if (mp == null) return;
            float f = Math.min(1f, (System.currentTimeMillis() - t0) / (ramp * 1000f));
            float v = 0.03f + 0.97f * f * f; // arranque muy suave
            try { mp.setVolume(v, v); } catch (Exception e) { return; }
            h.postDelayed(this, 1000);
        }
    };

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent in, int flags, int startId) {
        String act = in == null ? null : in.getAction();
        if (STOP.equals(act)) { end(true, false); return START_NOT_STICKY; }
        if (SNOOZE.equals(act)) { end(false, true); return START_NOT_STICKY; }
        try {
            alarm = new JSONObject(in.getStringExtra("alarm"));
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        begin();
        return START_NOT_STICKY;
    }

    void begin() {
        running = true;
        Notifier.channels(this);
        android.app.Notification n = notification();
        if (Build.VERSION.SDK_INT >= 29) startForeground(77, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(77, n);

        release();
        ramp = Math.max(5, alarm.optInt("ramp", 120));
        String name = alarm.optString("sound", "amanecer");
        int res = getResources().getIdentifier(name, "raw", getPackageName());
        if (res == 0) res = getResources().getIdentifier("amanecer", "raw", getPackageName());
        AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
        int session = ((AudioManager) getSystemService(Context.AUDIO_SERVICE)).generateAudioSessionId();
        mp = MediaPlayer.create(this, res, attrs, session);
        if (mp == null) { end(false, false); return; }
        mp.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
        mp.setLooping(true);
        mp.setVolume(0.03f, 0.03f);
        mp.start();
        t0 = System.currentTimeMillis();
        h.postDelayed(tick, 1000);
        h.postDelayed(() -> end(false, false), 10 * 60 * 1000L); // se apaga sola a los 10 min
    }

    void release() {
        h.removeCallbacksAndMessages(null);
        if (mp != null) {
            try { mp.stop(); } catch (Exception e) { /* ya detenido */ }
            mp.release();
            mp = null;
        }
    }

    void end(boolean stopped, boolean snooze) {
        release();
        long now = System.currentTimeMillis();
        try {
            if (alarm != null && snooze) {
                JSONObject s = new JSONObject(alarm.toString());
                s.put("id", 90);
                s.put("at", now + alarm.optInt("snooze", 10) * 60000L);
                s.remove("days");
                AlarmStore.schedule(this, s);
            }
            if (alarm != null && stopped) {
                AlarmStore.sp(this).edit().putLong("stoppedAt", now).apply();
                if (alarm.optBoolean("water", false))
                    Notifier.show(this, 78, "Buenos días", "Toma un vaso de agua antes de empezar el día.");
            }
        } catch (Exception e) { /* sin acción */ }
        stopForeground(true);
        stopSelf();
    }

    @Override public void onDestroy() { release(); running = false; super.onDestroy(); }

    PendingIntent svc(String act, int rc) {
        return PendingIntent.getService(this, rc, new Intent(this, AlarmService.class).setAction(act),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    android.app.Notification notification() {
        Intent open = new Intent(this, MainActivity.class).putExtra("ring", true)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, Notifier.CH_ALARM)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(alarm.optString("title", "Hora de despertar"))
                .setContentText(alarm.optString("body", "Buenos días"))
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setOngoing(true)
                .setFullScreenIntent(pi, true)
                .setContentIntent(pi)
                .addAction(0, "Posponer " + alarm.optInt("snooze", 10) + " min", svc(SNOOZE, 2))
                .addAction(0, "Detener", svc(STOP, 3))
                .build();
    }
}
