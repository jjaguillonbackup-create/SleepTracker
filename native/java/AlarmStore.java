package app.sueno.tracker;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;

/** Guarda las alarmas en SharedPreferences y las programa con AlarmManager. */
public class AlarmStore {
    static final String PREFS = "sleep_alarms";
    static final String FIRE = "app.sueno.tracker.FIRE";

    static SharedPreferences sp(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static void save(Context c, JSONObject a) { sp(c).edit().putString("a" + a.optInt("id"), a.toString()).apply(); }

    static JSONObject load(Context c, int id) {
        String s = sp(c).getString("a" + id, null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (Exception e) { return null; }
    }

    static void remove(Context c, int id) { sp(c).edit().remove("a" + id).apply(); }

    /** Una alarma se repite si no es de una sola vez ("at") y tiene días. */
    static boolean repeats(JSONObject a) {
        JSONArray d = a.optJSONArray("days");
        return !a.has("at") && d != null && d.length() > 0;
    }

    static boolean hasDay(JSONArray d, int day) {
        for (int i = 0; i < d.length(); i++) if (d.optInt(i) == day) return true;
        return false;
    }

    /** Próximo disparo estrictamente posterior a "after" (días: 1=domingo ... 7=sábado). */
    static long next(JSONObject a, long after) {
        JSONArray days = a.optJSONArray("days");
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(after);
        cal.set(Calendar.HOUR_OF_DAY, a.optInt("hour"));
        cal.set(Calendar.MINUTE, a.optInt("minute"));
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        for (int i = 0; i < 8; i++) {
            boolean dayOk = days == null || days.length() == 0 || hasDay(days, cal.get(Calendar.DAY_OF_WEEK));
            if (cal.getTimeInMillis() > after && dayOk) return cal.getTimeInMillis();
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }
        return -1;
    }

    static PendingIntent pending(Context c, int id) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(FIRE).putExtra("id", id);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean canExact(Context c) {
        if (Build.VERSION.SDK_INT < 31) return true;
        return ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).canScheduleExactAlarms();
    }

    /** Devuelve true si quedó programada con precisión exacta. */
    static boolean schedule(Context c, JSONObject a) {
        try {
            int id = a.getInt("id");
            long at = a.has("at") ? a.getLong("at") : next(a, System.currentTimeMillis());
            if (at < 0) return false;
            save(c, a);
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            PendingIntent pi = pending(c, id);
            if (!canExact(c)) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                return false;
            }
            if ("wake".equals(a.optString("kind"))) {
                PendingIntent show = PendingIntent.getActivity(c, id, new Intent(c, MainActivity.class),
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), pi);
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static void cancel(Context c, int id) {
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(pending(c, id));
        remove(c, id);
    }

    static void rescheduleAll(Context c) {
        for (String k : sp(c).getAll().keySet()) {
            if (!k.matches("a\\d+")) continue;
            JSONObject a = load(c, Integer.parseInt(k.substring(1)));
            if (a == null) continue;
            if (a.has("at") && a.optLong("at") <= System.currentTimeMillis()) { remove(c, a.optInt("id")); continue; }
            schedule(c, a);
        }
    }
}
