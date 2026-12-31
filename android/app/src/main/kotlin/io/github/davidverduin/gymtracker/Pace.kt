package io.github.davidverduin.gymtracker

import java.util.Locale

/** Distancia y ritmo, como los escribe la aplicación (`shared/src/cardio.js`). */
object Pace {
    private val ES = Locale.forLanguageTag("es-ES")
    fun km(m: Double) = "%.2f km".format(ES, Math.floor(m / 10) / 100)
    /** A pie, minutos por kilómetro; sobre ruedas, km/h. `v` en metros por segundo. */
    fun speed(v: Double, kind: String): String { if (v <= 0) return ""; if (kind != "outdoor") return "%.1f km/h".format(ES, v * 3.6); val s = Math.round(1000 / v); return "%d:%02d min/km".format(ES, s / 60, s % 60) }
    fun text(m: Double, v: Double, kind: String) = listOf(km(m), speed(v, kind)).filter { it.isNotEmpty() }.joinToString(" · ")
}
