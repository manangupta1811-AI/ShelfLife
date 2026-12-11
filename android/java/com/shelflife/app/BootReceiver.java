package com.shelflife.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/** Android forgets repeating alarms on reboot. This puts ours back. */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context ctx, Intent intent) {
        SharedPreferences p = ctx.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE);
        if (p.getBoolean("enabled", true)) {
            ReminderReceiver.schedule(ctx, p.getInt("hour", 9));
        }
    }
}
