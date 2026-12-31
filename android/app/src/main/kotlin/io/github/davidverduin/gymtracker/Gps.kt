package io.github.davidverduin.gymtracker

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.location.OnNmeaMessageListener
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import kotlin.math.pow

/** El GPS del móvil y el barómetro si lo tiene, sin los servicios de Google. Solo gasta entre `start` y `stop`. */
class Gps(private val context: Context, private val found: (Location) -> Unit, private val changed: () -> Unit) : LocationListener, SensorEventListener, OnNmeaMessageListener {
    private val places = context.getSystemService(LocationManager::class.java); private val sensors = context.getSystemService(SensorManager::class.java)
    private var on = false; private var air = 0.0; private var airs = 0
    /** Metros entre el nivel del mar y la altura que da el GPS. Lo dice el propio GPS aparte. */
    var sea: Double? = null; private set

    /** Al encender la ubicación hay que volver a pedirla: lo que se pidió con ella apagada, Android ya no lo atiende. */
    private val switched = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) { if (enabled(c)) renew(); changed() } }

    fun start(): Boolean {
        if (on) return true; if (!ask()) return false
        ContextCompat.registerReceiver(context, switched, IntentFilter(LocationManager.PROVIDERS_CHANGED_ACTION), ContextCompat.RECEIVER_NOT_EXPORTED); on = true; return true
    }
    fun stop() { if (!on) return; on = false; context.unregisterReceiver(switched); drop() }
    /** Vuelve a pedir lo mismo. */
    fun renew() { if (on) { drop(); ask() } }

    @SuppressLint("MissingPermission") // lo mira `precise`
    private fun ask(): Boolean {
        if (!precise(context) || LocationManager.GPS_PROVIDER !in places.allProviders) return false
        places.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, this, Looper.getMainLooper()); places.addNmeaListener(this, Handler(Looper.getMainLooper()))
        sensors?.getDefaultSensor(Sensor.TYPE_PRESSURE)?.let { sensors.registerListener(this, it, SensorManager.SENSOR_DELAY_NORMAL) }
        return true
    }
    private fun drop() { places.removeUpdates(this); places.removeNmeaListener(this); sensors?.unregisterListener(this) }

    /** Altura según la presión, con la media desde la última vez que se preguntó. Vale para saber cuánto se sube, no a qué altura se está. */
    fun height(): Double? { if (airs == 0) return null; val p = air / airs; air = 0.0; airs = 0; return 44_330.77 * (1 - (p / 1013.25).pow(0.190263)) }

    override fun onLocationChanged(l: Location) = found(l)
    override fun onProviderEnabled(provider: String) = changed()
    override fun onProviderDisabled(provider: String) = changed()
    @Deprecated("Android 9 y anteriores fallan si falta") override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit
    override fun onSensorChanged(e: SensorEvent) { if (airs > 50) { air = 0.0; airs = 0 }; air += e.values[0]; airs++ }
    override fun onAccuracyChanged(s: Sensor?, accuracy: Int) = Unit
    override fun onNmeaMessage(message: String, timestamp: Long) { separation(message)?.let { sea = it } }

    companion object {
        fun precise(c: Context) = ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        /** Con el GPS del móvil apagado no llega nada, ni con permiso. */
        fun enabled(c: Context) = c.getSystemService(LocationManager::class.java).let { LocationManager.GPS_PROVIDER in it.allProviders && it.isProviderEnabled(LocationManager.GPS_PROVIDER) }
        /** De «$GPGGA,…,M,51.6,M,…» saca 51.6. Sin posición no vale. */
        fun separation(m: String): Double? { if (m.length < 6 || !m.startsWith("$") || m.substring(3, 6) != "GGA") return null; val w = m.split(','); return if (w.size > 12 && w[6] != "0" && w[12] == "M") w[11].toDoubleOrNull() else null }
    }
}
