package io.github.davidverduin.gymtracker

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.pow

/** Un punto del GPS. `t`: segundos de cronómetro, sin las pausas. `acc`: metros de error. `v`: metros por segundo. `alt` y `baro`: altura según el GPS y según el barómetro. */
data class Fix(val t: Double, val lat: Double, val lon: Double, val acc: Double, val v: Double? = null, val alt: Double? = null, val baro: Double? = null) {
    /** Como se guarda en el fichero de la ruta. */
    fun line() = "p %.3f %.7f %.7f %.1f %s %s %s".format(java.util.Locale.ROOT, t, lat, lon, acc, num(v), num(alt), num(baro))
    private fun num(x: Double?) = x?.let { "%.2f".format(java.util.Locale.ROOT, it) } ?: "-"
    companion object {
        /** Nulo si no es un punto, o si la línea se quedó a medias al cerrarse la aplicación. */
        fun of(line: String): Fix? {
            val w = line.split(' '); if (w.size != 8 || w[0] != "p") return null
            val n = w.drop(1).map { it.toDoubleOrNull() }; return Fix(n[0] ?: return null, n[1] ?: return null, n[2] ?: return null, n[3] ?: return null, n[4], n[5], n[6])
        }
    }
}

/**
 * La distancia y el ritmo en marcha, para la notificación y el aviso de cada kilómetro: con la pantalla apagada la interfaz no hace cuentas.
 * Son las de `shared/src/route.js`, donde se explican. Las dos versiones se prueban con las mismas rutas (`shared/test/rutas.txt`): si cambia una, cambia la otra.
 */
class Tracker(kind: String) {
    private class Clean(val t: Double, val lat: Double, val lon: Double, val v: Double?)

    private val top = if (kind == "outdoor") 12.0 else 35.0
    private val win = ArrayList<Fix>(); private var odd = ArrayList<Fix>(); private val trail = ArrayList<Clean>()
    private var next = 0; private var last = -1.0; private var near = 0.0
    private var gap = false; private var anchor: Clean? = null; private var latest: Clean? = null; private var kept: Clean? = null
    var dist = 0.0; private set
    /** Segundos de cronómetro al completar cada kilómetro. */
    val marks = ArrayList<Double>()

    fun push(p: Fix) {
        if (!(p.t > last && p.acc > 0 && p.acc <= POOR && abs(p.lat) <= 89 && abs(p.lon) <= 180)) return
        val was = win.lastOrNull(); if (was == null || fits(was, p)) return take(p)
        val o = odd.lastOrNull(); if (o != null && !(p.t > o.t)) return
        if (o == null || !fits(o, p)) odd = ArrayList(); odd.add(p)
        if (odd.size >= 5) { val l = odd; close(false); l.forEach(::take) }
    }

    fun pause() { close(false); odd = ArrayList() }

    /** Metros por segundo ahora mismo, o cero si se está parado o sin señal. */
    fun speed(t: Double): Double {
        val l = win.filter { it.t > t - RECENT }; if (l.size < 3 || t - last > 10) return 0.0
        val v = l.mapNotNull { it.v }; val s: Double
        if (v.size * 2 >= l.size) s = v.sum() / v.size
        else {
            val m = l.sumOf { it.t } / l.size; val tt = l.sumOf { (it.t - m).pow(2) }; val c = cos(l[0].lat * RAD); val k = RADIUS * RAD / tt
            s = hypot(l.sumOf { (it.t - m) * turn(it.lon - l[0].lon) * c } * k, l.sumOf { (it.t - m) * (it.lat - l[0].lat) } * k)
        }
        return if (s < STILL) 0.0 else s
    }

    private fun fits(a: Fix, b: Fix) = metres(a.lat, a.lon, b.lat, b.lon) <= top * (b.t - a.t) + a.acc + b.acc
    private fun metres(a: Clean, b: Clean) = metres(a.lat, a.lon, b.lat, b.lon)

    private fun take(p: Fix) {
        val was = win.lastOrNull(); if (was != null && p.t - was.t > HOLE) close(true)
        win.add(p); last = p.t; odd = ArrayList()
        while (win[next].t <= p.t - LAG) { settle(smooth(win[next])); next++ }
        while (win[0].t < win[next].t - LAG) { win.removeAt(0); next-- }
    }

    private fun close(hole: Boolean) {
        while (next < win.size) settle(smooth(win[next++]))
        val a = anchor; val l = latest
        if (a != null && l != null) { val half = stride(l.t - a.t) / 2; if (metres(a, l) >= half && moving(l, half)) walk(a, l) }
        win.clear(); trail.clear(); next = 0; anchor = null; latest = null; gap = hole
    }

    private fun settle(q: Clean) {
        latest = q; val a = anchor
        if (a == null) { val from = kept; if (gap && from != null) add(from, q) else keep(q); gap = false; return }
        val far = metres(a, q); val step = stride(q.t - a.t)
        if (far < step / 2) near = q.t
        else if (far >= step) { if (moving(q, step / 2)) return walk(a, q); anchor = q; near = q.t; trail.clear() }
        trail.add(q); if (trail.size > 2 * LAG) trail.removeAt(0)
    }

    private fun moving(q: Clean, m: Double) = m >= STILL * (q.t - near) && (q.v == null || q.v >= STILL)

    private fun walk(start: Clean, q: Clean) {
        var bend: Clean? = null; var most = BEND * metres(start, q); for (p in trail) { val m = aside(start, q, p); if (m > most) { most = m; bend = p } }
        var from = start; if (bend != null) { add(from, bend); from = bend }; add(from, q)
    }

    private fun add(from: Clean, q: Clean) {
        val m = metres(from, q); val was = kept ?: from
        while (dist + m >= (marks.size + 1) * 1000) marks.add(was.t + (q.t - was.t) * ((marks.size + 1) * 1000 - dist) / m)
        dist += m; keep(q)
    }

    private fun keep(q: Clean) { kept = q; anchor = q; near = q.t; trail.clear() }

    private fun smooth(p: Fix): Clean {
        var s0 = 0.0; var s1 = 0.0; var s2 = 0.0; var s3 = 0.0; var s4 = 0.0; var x0 = 0.0; var x1 = 0.0; var x2 = 0.0; var y0 = 0.0; var y1 = 0.0; var y2 = 0.0
        var before = 0; var after = 0; var vw = 0.0; var v = 0.0; val c = cos(p.lat * RAD)
        for (q in win) {
            val u = q.t - p.t; if (abs(u) > LAG) continue
            val k = 1 - (u / (LAG + 1)).pow(2); val w = k * k / max(3.0, q.acc).pow(2); val x = turn(q.lon - p.lon) * c; val y = q.lat - p.lat; val u2 = u * u
            s0 += w; s1 += w * u; s2 += w * u2; s3 += w * u2 * u; s4 += w * u2 * u2; x0 += w * x; x1 += w * x * u; x2 += w * x * u2; y0 += w * y; y1 += w * y * u; y2 += w * y * u2
            if (u < 0) before++ else if (u > 0) after++
            if (q.v != null) { vw += w; v += w * q.v }
        }
        var x = x0 / s0; var y = y0 / s0; val flat = s0 * s2 - s1 * s1
        if (before >= 3 && after >= 3) {
            val c0 = s2 * s4 - s3 * s3; val c1 = s2 * s3 - s1 * s4; val c2 = s1 * s3 - s2 * s2; val det = s0 * c0 + s1 * c1 + s2 * c2
            if (det > 0) { x = (c0 * x0 + c1 * x1 + c2 * x2) / det; y = (c0 * y0 + c1 * y1 + c2 * y2) / det }
        } else if (flat > 1e-12) { x = (s2 * x0 - s1 * x1) / flat; y = (s2 * y0 - s1 * y1) / flat }
        return Clean(p.t, p.lat + y, turn(p.lon + x / c), if (vw > 0) v / vw else null)
    }

    private fun aside(a: Clean, b: Clean, p: Clean): Double {
        val c = cos(a.lat * RAD); val x = turn(b.lon - a.lon) * c; val y = b.lat - a.lat; val l = hypot(x, y)
        return RADIUS * RAD * abs(x * (p.lat - a.lat) - y * turn(p.lon - a.lon) * c) / (if (l == 0.0) 1.0 else l)
    }

    companion object {
        private const val LAG = 7; private const val HOLE = 20; private const val POOR = 35.0; private const val STILL = 0.4; private const val RECENT = 12; private const val BEND = 0.22
        private const val RADIUS = 6_371_008.8; private const val RAD = PI / 180
        private fun stride(secs: Double) = if (secs > 12) 20.0 else if (secs > 6) 15.0 else 10.0
        private fun turn(d: Double) = if (d > 180) d - 360 else if (d < -180) d + 360 else d
        private fun metres(lat: Double, lon: Double, lat2: Double, lon2: Double) = RADIUS * RAD * hypot(turn(lon2 - lon) * cos((lat + lat2) / 2 * RAD), lat2 - lat)
    }
}
