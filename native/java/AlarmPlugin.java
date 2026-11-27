package app.sueno.tracker;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import org.json.JSONObject;

/** Puente JS <-> Android. Desde la web: Capacitor.registerPlugin('SleepAlarm'). */
@CapacitorPlugin(
    name = "SleepAlarm",
    permissions = { @Permission(alias = "notifications", strings = { "android.permission.POST_NOTIFICATIONS" }) }
)
public class AlarmPlugin extends Plugin {

    @PluginMethod
    public void schedule(PluginCall call) {
        try {
            JSONObject a = new JSONObject(call.getData().toString());
            boolean exact = AlarmStore.schedule(getContext(), a);
            JSObject r = new JSObject();
            r.put("exact", exact);
            call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        Integer id = call.getInt("id");
        if (id != null) AlarmStore.cancel(getContext(), id);
        call.resolve();
    }

    @PluginMethod
    public void canExact(PluginCall call) {
        JSObject r = new JSObject();
        r.put("exact", AlarmStore.canExact(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void openExactSettings(PluginCall call) {
        Context c = getContext();
        if (android.os.Build.VERSION.SDK_INT >= 31) {
            c.startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + c.getPackageName()))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
        call.resolve();
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        getContext().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod
    public void getRinging(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ringing", AlarmService.running);
        call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().startService(new Intent(getContext(), AlarmService.class).setAction(AlarmService.STOP));
        call.resolve();
    }

    @PluginMethod
    public void snooze(PluginCall call) {
        getContext().startService(new Intent(getContext(), AlarmService.class).setAction(AlarmService.SNOOZE));
        call.resolve();
    }

    /** Devuelve la hora (ms) en que el usuario detuvo la alarma, una sola vez. 0 si no hay. */
    @PluginMethod
    public void consumeStopped(PluginCall call) {
        android.content.SharedPreferences sp = AlarmStore.sp(getContext());
        long at = sp.getLong("stoppedAt", 0);
        if (at > 0) sp.edit().remove("stoppedAt").apply();
        JSObject r = new JSObject();
        r.put("at", at);
        call.resolve(r);
    }
}
