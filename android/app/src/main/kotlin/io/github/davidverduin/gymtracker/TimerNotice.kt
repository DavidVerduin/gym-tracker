package io.github.davidverduin.gymtracker

import android.Manifest
import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/** La notificación del cronómetro. El tiempo lo dibuja Android: no hace falta que la aplicación siga viva para que avance. */
class TimerNotice(private val context: Context) {
    private val manager = NotificationManagerCompat.from(context)

    fun allowed() = manager.areNotificationsEnabled() &&
        (Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)

    @SuppressLint("MissingPermission")
    fun show(t: Timer, n: Now) {
        if (!t.shown) return manager.cancel(ID)
        if (allowed()) manager.notify(ID, build(t, n))
    }

    /** Mientras se graba una ruta es la misma notificación, con la distancia y el ritmo, y sin «Reiniciar»: pondría a cero el tiempo de la ruta. */
    fun build(t: Timer, n: Now): Notification {
        // Importancia normal pero sin sonido ni vibración: con una menor, Android la esconde en la pantalla de bloqueo.
        manager.createNotificationChannel(NotificationChannel(CHANNEL, context.getString(R.string.timer), NotificationManager.IMPORTANCE_DEFAULT).apply {
            setSound(null, null); enableVibration(false); setShowBadge(false); lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
        })
        val elapsed = t.elapsed(n); val open = RouteStore(context).open; val route = RouteService.text(n)
        val b = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.pesa).setColor(ContextCompat.getColor(context, R.color.marca))
            .setContentTitle(if (t.running) route ?: context.getString(R.string.timer_running) else context.getString(R.string.timer_paused, clock(elapsed)))
            .setContentText(if (open && route == null) context.getString(R.string.route_cut) else if (t.running) null else route)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH).setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true).setOnlyAlertOnce(true).setRequestPromotedOngoing(true)
            .setContentIntent(PendingIntent.getActivity(context, 0, Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE))
            .addAction(0, context.getString(if (t.running) R.string.pause else if (elapsed > 0) R.string.resume else R.string.start), press(TimerReceiver.TOGGLE))
        if (!open) b.addAction(0, context.getString(R.string.reset), press(TimerReceiver.RESET))
        if (t.running) b.setWhen(n.wall - elapsed).setUsesChronometer(true).setShowWhen(true) else b.setShowWhen(false)
        return b.build()
    }

    private fun press(action: String) = PendingIntent.getBroadcast(context, 0, Intent(context, TimerReceiver::class.java).setAction(action), PendingIntent.FLAG_IMMUTABLE)

    companion object {
        const val ID = 1
        private const val CHANNEL = "cronometro"
        fun clock(ms: Long): String { val s = ms / 1000; val h = s / 3600; return (if (h > 0) "$h:" else "") + "%02d:%02d".format(s / 60 % 60, s % 60) }
    }
}
