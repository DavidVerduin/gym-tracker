package io.github.davidverduin.gymtracker

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.Location
import android.media.AudioAttributes
import android.os.Build
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * Graba la ruta con la pantalla apagada. Android solo deja usar el GPS así desde un servicio con notificación, que se pone en marcha con la aplicación a la vista.
 * El tiempo es el del cronómetro: si está en pausa, los puntos no se guardan.
 */
class RouteService : Service() {
    private val route by lazy { RouteStore(this) }; private val clock by lazy { TimerStore(this) }
    private val gps by lazy { Gps(this, ::found) { listener?.invoke(null) } }
    private lateinit var tracker: Tracker; private var awake: PowerManager.WakeLock? = null
    private var count = 0; private var moving = false; private var told = ""; private var toldAt = 0L

    override fun onBind(intent: Intent?) = null
    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        if (current == null) { if (!begin()) { stopSelf(); return START_NOT_STICKY } } else if (front()) gps.renew()
        return START_STICKY
    }

    private fun begin(): Boolean {
        val timer = clock.read(); if (!front() || !route.open || !gps.start()) return false
        // Lo que ya había: tras un cierre se sigue donde iba.
        tracker = Tracker(route.kind); val all = route.lines(); count = all.size; for (l in all) if (l == "x") tracker.pause() else Fix.of(l)?.let(tracker::push)
        moving = timer.running; current = this; hold(moving); show(true); listener?.invoke(null); return true
    }

    /** Si Android la vuelve a abrir por su cuenta, puede negarle el GPS: entonces se sigue al entrar en la aplicación. */
    private fun front() = try { ServiceCompat.startForeground(this, TimerNotice.ID, TimerNotice(this).build(clock.read(), clock.now()), ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION); true } catch (e: Exception) { Log.w("Ruta", "Android no deja seguir grabando en segundo plano", e); false }

    /** El procesador no se duerme mientras se corre: el GPS seguiría, pero los puntos llegarían tarde y a trompicones. */
    private fun hold(on: Boolean) {
        val lock = awake ?: getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ogagym:ruta").apply { setReferenceCounted(false) }.also { awake = it }
        if (on) lock.acquire(24 * 3_600_000L) else if (lock.isHeld) lock.release()
    }

    private fun found(l: Location) {
        seen = l; seenAt = l.elapsedRealtimeNanos / 1_000_000; val now = clock.now(); val timer = clock.read()
        val t = (timer.elapsed(now) - (now.mono - seenAt)) / 1000.0; val air = gps.height(); if (!timer.running || t < 0) { listener?.invoke(null); return }
        val sea = route.sea ?: (gps.sea ?: 0.0).also { route.sea = it }
        add(Fix(t, l.latitude, l.longitude, if (l.hasAccuracy()) l.accuracy.toDouble() else 99.0, if (l.hasSpeed()) l.speed.toDouble() else null, if (l.hasAltitude()) l.altitude - sea else null, air).line())
    }
    private fun add(line: String) {
        val km = tracker.marks.size; route.add(line); count++; if (line == "x") tracker.pause() else Fix.of(line)?.let(tracker::push)
        if (tracker.marks.size > km) buzz(); listener?.invoke(line); show(line == "x")
    }
    /** Un kilómetro más: se nota en el bolsillo, también con la pantalla apagada. Como cualquier aviso, calla si el móvil está en «No molestar». */
    private fun buzz() {
        val v = getSystemService(Vibrator::class.java); val e = VibrationEffect.createWaveform(longArrayOf(0, 350, 150, 350), -1)
        if (Build.VERSION.SDK_INT >= 33) v.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_NOTIFICATION)) else @Suppress("DEPRECATION") v.vibrate(e, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build())
    }

    /** El cronómetro ha cambiado, desde la aplicación o desde la notificación. */
    private fun timed(t: Timer) { if (t.running == moving) return; moving = t.running; hold(moving); if (!moving) add("x") else show(true) }

    /** Como mucho cada dos segundos, y solo si cambia lo que se lee. */
    private fun show(now: Boolean) {
        val n = clock.now(); val text = text(n); if (!now && (text == told || n.mono - toldAt < 2000)) return
        told = text; toldAt = n.mono; TimerNotice(this).show(clock.read(), n)
    }
    private fun text(n: Now): String {
        val t = clock.read(); val v = if (t.running) tracker.speed(t.elapsed(n) / 1000.0) else 0.0
        return Pace.text(tracker.dist, v, route.kind)
    }

    override fun onDestroy() { if (current == this) current = null; gps.stop(); hold(false); super.onDestroy() }

    companion object {
        @Volatile private var current: RouteService? = null
        /** La interfaz, si está abierta. Recibe cada línea nueva, o nulo si lo que cambia es el estado del GPS. */
        @Volatile var listener: ((String?) -> Unit)? = null
        /** El último sitio, y cuándo llegó, según el reloj que no se puede cambiar. */
        @Volatile var seen: Location? = null
        @Volatile var seenAt = 0L
        val running get() = current != null
        val count get() = current?.count ?: 0
        /** Lo que va en la notificación mientras se graba. */
        fun text(n: Now) = current?.text(n)
        fun timed(t: Timer) { current?.timed(t) }
        fun start(c: Context) = ContextCompat.startForegroundService(c, Intent(c, RouteService::class.java))
        fun stop(c: Context) { current?.let { ServiceCompat.stopForeground(it, STOP_FOREGROUND_DETACH) }; c.stopService(Intent(c, RouteService::class.java)); seen = null }
    }
}
