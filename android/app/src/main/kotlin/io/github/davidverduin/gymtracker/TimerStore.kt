package io.github.davidverduin.gymtracker

import android.content.Context
import android.os.SystemClock
import android.provider.Settings

/** Guarda el cronómetro fuera de la interfaz: la notificación funciona aunque la aplicación esté cerrada. */
class TimerStore(private val context: Context) {
    private val prefs = context.getSharedPreferences("cronometro", Context.MODE_PRIVATE)

    fun now() = Now(System.currentTimeMillis(), SystemClock.elapsedRealtime(), Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, 0))

    fun read() = Timer(prefs.getBoolean("running", false), prefs.getLong("acc", 0), prefs.getLong("wall", 0), prefs.getLong("mono", 0), prefs.getInt("boot", 0), prefs.getBoolean("shown", false))

    /** Cambia, guarda y pone la notificación al día. `commit`: el proceso puede morir justo después. */
    fun update(change: (Timer, Now) -> Timer): Timer = synchronized(LOCK) {
        val t = change(read(), now())
        prefs.edit().putBoolean("running", t.running).putLong("acc", t.acc).putLong("wall", t.wall).putLong("mono", t.mono).putInt("boot", t.boot).putBoolean("shown", t.shown).commit()
        RouteService.timed(t); TimerNotice(context).show(t, now())
        listener?.invoke()
        t
    }

    companion object {
        private val LOCK = Any()
        /** La interfaz, si está abierta, para enterarse de lo que se pulsa en la notificación. */
        @Volatile var listener: (() -> Unit)? = null
    }
}
