package app.sueno.tracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONObject;

public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        int id = i.getIntExtra("id", -1);
        JSONObject a = AlarmStore.load(c, id);
        if (a == null) return;
        if (AlarmStore.repeats(a)) AlarmStore.schedule(c, a); else AlarmStore.remove(c, id);

        if ("wake".equals(a.optString("kind"))) {
            Intent s = new Intent(c, AlarmService.class).setAction(AlarmService.START).putExtra("alarm", a.toString());
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(s); else c.startService(s);
        } else {
            Notifier.show(c, id, a.optString("title", "Sueño"), a.optString("body", ""));
        }
    }
}
