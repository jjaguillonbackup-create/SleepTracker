package app.sueno.tracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Reprograma las alarmas después de reiniciar el teléfono o actualizar la app. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) { AlarmStore.rescheduleAll(c); }
}
