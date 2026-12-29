package io.github.davidverduin.gymtracker

import kotlin.math.max

/** Relojes del móvil: la hora, que alguien puede cambiar; el tiempo desde que se encendió, que no; y cuántas veces se ha encendido. */
data class Now(val wall: Long, val mono: Long, val boot: Int)

/**
 * El cronómetro. No cuenta: guarda cuándo empezó, así que sigue siendo exacto aunque Android cierre la aplicación.
 * `shown`: tiene notificación. Los mismos casos que la versión web, en shared/src/timer.js.
 */
data class Timer(val running: Boolean = false, val acc: Long = 0, val wall: Long = 0, val mono: Long = 0, val boot: Int = 0, val shown: Boolean = false) {
    fun elapsed(n: Now): Long = when {
        !running -> acc
        n.boot == boot -> acc + max(0, n.mono - mono)
        // El móvil se ha reiniciado: solo queda la hora. Si también la han cambiado, al menos ha pasado lo que lleva encendido.
        else -> acc + max(n.mono, n.wall - wall)
    }

    /** Lo mismo, contado desde ahora. Tras un reinicio deja de depender de la hora. */
    fun rebase(n: Now) = copy(acc = elapsed(n), wall = n.wall, mono = n.mono, boot = n.boot)
    fun toggle(n: Now) = rebase(n).copy(running = !running, shown = true)
    /** Vuelve a cero y, si estaba en marcha, sigue en marcha. */
    fun reset(n: Now) = rebase(n).copy(acc = 0)
    fun hide() = copy(running = false, acc = 0, shown = false)
}
