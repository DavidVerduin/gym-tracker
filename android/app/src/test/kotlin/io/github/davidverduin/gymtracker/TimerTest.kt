package io.github.davidverduin.gymtracker

import org.junit.Assert.assertEquals
import org.junit.Test

private const val MIN = 60_000L

class TimerTest {
    private val start = Now(wall = 1_000 * MIN, mono = 500 * MIN, boot = 7)
    private fun after(ms: Long, jump: Long = 0) = Now(start.wall + ms + jump, start.mono + ms, start.boot)
    private val going = Timer().toggle(start)

    @Test fun `iniciar, pausar, seguir y reiniciar`() {
        assertEquals(5 * MIN, going.elapsed(after(5 * MIN)))
        val paused = going.toggle(after(5 * MIN)); assertEquals(5 * MIN, paused.elapsed(after(90 * MIN)))
        val again = paused.toggle(after(90 * MIN)); assertEquals(6 * MIN, again.elapsed(after(91 * MIN)))
        val zero = again.reset(after(91 * MIN)); assertEquals(true, zero.running); assertEquals(MIN, zero.elapsed(after(92 * MIN)))
        assertEquals(Timer().copy(wall = zero.wall, mono = zero.mono, boot = zero.boot), zero.hide())
    }

    @Test fun `T02-C4 cambiar la hora no cambia el tiempo`() {
        for (jump in listOf(-3 * 60 * MIN, 60 * MIN, 400 * 24 * 60 * MIN)) {
            assertEquals(7 * MIN, going.elapsed(after(7 * MIN, jump)))
            assertEquals(9 * MIN, going.rebase(after(7 * MIN, jump)).elapsed(after(9 * MIN, jump)))
        }
    }

    @Test fun `T02-C4 reiniciar el móvil no lo estropea`() {
        // Tres minutos en marcha, dos apagado y uno desde que se ha encendido.
        val on = Now(start.wall + 6 * MIN, MIN, 8)
        assertEquals(6 * MIN, going.elapsed(on))
        // A partir de ahí ya no depende de la hora.
        val fixed = going.rebase(on); assertEquals(8 * MIN, fixed.elapsed(Now(5, 3 * MIN, 8)))
        // Parado no avanza, ni aunque se reinicie.
        assertEquals(3 * MIN, going.toggle(after(3 * MIN)).elapsed(on))
    }

    @Test fun `T02-C4 reiniciar con la hora atrasada no da un tiempo negativo`() {
        assertEquals(MIN, going.elapsed(Now(5, MIN, 8)))
    }

    @Test fun `el tiempo se lee como un reloj`() {
        assertEquals(listOf("00:00", "00:59", "59:59", "1:02:03"), listOf(0L, 59_999, 3_599_000, 3_723_000).map(TimerNotice::clock))
    }
}
