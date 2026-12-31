package io.github.davidverduin.gymtracker

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class TrackerTest {
    /** Las rutas inventadas de `shared/test/route.test.js`, con lo que da allí cada una. */
    @Test fun `T33-C3 la notificación hace las mismas cuentas que la aplicación`() {
        var tracker = Tracker("outdoor"); var name = ""; var checks = 0; val last = HashMap<String, Double>()
        for (line in File("../../shared/test/rutas.txt").readLines()) {
            val w = line.split(' ')
            when (w[0]) {
                "ruta" -> { name = w[1]; tracker = Tracker(w[2]) }
                "x" -> tracker.pause()
                "p" -> tracker.push(Fix.of(line)!!)
                "=" -> { val at = "$name, segundo ${w[1]}"; assertEquals(at, w[2].toDouble(), tracker.dist, 0.01); assertEquals(at, w[3].toDouble(), tracker.speed(w[1].toDouble()), 0.001); checks++; last[name] = tracker.dist }
                "km" -> assertEquals(name, w.drop(1).map { it.toDouble() }, tracker.marks.map { Math.round(it * 100) / 100.0 })
            }
        }
        assertTrue("$checks comprobaciones", checks > 60); assertTrue(last.toString(), last.size == 5 && last.values.any { it > 2000 })
    }

    @Test fun `un punto se guarda en una línea y se recupera`() {
        val f = Fix(12.345, 40.4123456, -3.6987654, 4.5, 3.21, 655.0, null); assertEquals(f, Fix.of(f.line()))
        for (bad in listOf("", "x", "p 1.0 40.0", f.line().dropLast(4), "p a b c d e f g")) assertEquals(bad, null, Fix.of(bad))
    }
}

class NoticeTest {
    @Test fun `T33-C3 distancia y ritmo se leen igual que en la aplicación`() {
        assertEquals("3,20 km · 5:27 min/km", Pace.text(3209.9, 1000 / 327.0, "outdoor")); assertEquals("0,00 km", Pace.text(4.0, 0.0, "outdoor"))
        assertEquals("12,05 km · 28,8 km/h", Pace.text(12_050.0, 8.0, "cycling")); assertEquals("6:00 min/km", Pace.speed(1000 / 359.6, "outdoor"))
    }

    @Test fun `la altura del GPS se pasa a metros sobre el nivel del mar`() {
        assertEquals(51.6, Gps.separation("\$GPGGA,123519,4024.9,N,00341.0,W,1,08,0.9,655.4,M,51.6,M,,*47"))
        for (bad in listOf("", "\$GP", "\$GPRMC,1,2", "\$GNGGA,123519,,,,,0,00,,,M,,M,,*47", "\$GPGGA,1,2")) assertEquals(bad, null, Gps.separation(bad))
    }
}
