package app.sueno.tracker;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;

public class Notifier {
    static final String CH_REM = "reminders";
    static final String CH_ALARM = "wake_alarm";

    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel(CH_REM, "Recordatorios", NotificationManager.IMPORTANCE_DEFAULT));
        NotificationChannel ch = new NotificationChannel(CH_ALARM, "Alarma de despertar", NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(null, null); // el sonido lo reproduce AlarmService con volumen progresivo
        nm.createNotificationChannel(ch);
    }

    static void show(Context c, int id, String title, String body) {
        channels(c);
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        android.app.Notification n = new NotificationCompat.Builder(c, CH_REM)
                .setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle(title).setContentText(body)
                .setAutoCancel(true).setContentIntent(open).build();
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, n);
    }
}
