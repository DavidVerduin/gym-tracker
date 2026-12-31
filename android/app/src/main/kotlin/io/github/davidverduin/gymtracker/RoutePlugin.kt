package io.github.davidverduin.gymtracker

import android.Manifest
import android.content.Intent
import android.location.Location
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback

/** Grabar una ruta, para la interfaz. Las cuentas que se enseñan las hace ella con los mismos puntos. */
@CapacitorPlugin(name = "Route", permissions = [Permission(alias = "place", strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION])])
class RoutePlugin : Plugin() {
    private val store by lazy { RouteStore(context) }; private val clock by lazy { TimerStore(context) }
    /** Para encontrar los satélites antes de salir. Solo con la aplicación delante. */
    private val early by lazy { Gps(context, { RouteService.seen = it; RouteService.seenAt = it.elapsedRealtimeNanos / 1_000_000; tell(null) }) { tell(null) } }
    private var watching = false; private var asked = false

    override fun load() { RouteService.listener = ::tell; resume() }
    override fun handleOnDestroy() { RouteService.listener = null; early.stop() }
    override fun handleOnPause() { early.stop() }
    override fun handleOnResume() { resume(); if (watching && !RouteService.running) early.start(); tell(null) }
    /** Si Android cerró la aplicación a mitad de una ruta, o dejó de darle el GPS por no estar a la vista, se sigue grabando al volver a ella. */
    private fun resume() { if (store.open && Gps.precise(context) && (!RouteService.running || (clock.read().running && SystemClock.elapsedRealtime() - RouteService.seenAt > 4000))) RouteService.start(context) }

    private fun tell(line: String?) { val s = state(); if (line != null) s.put("line", line); notifyListeners("change", s) }
    private fun state(): JSObject {
        val at = RouteService.seen; val fresh = at != null && SystemClock.elapsedRealtime() - RouteService.seenAt < 10_000
        return JSObject().put("id", store.id).put("kind", store.kind).put("open", store.open).put("recording", RouteService.running).put("count", if (RouteService.running) RouteService.count else store.lines().size).put("elapsed", store.elapsed)
            .put("permission", permission()).put("on", Gps.enabled(context)).put("place", if (fresh) place(at!!) else null)
            .put("free", context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)).put("brand", Build.MANUFACTURER.lowercase())
    }
    private fun place(l: Location) = JSObject().put("lat", l.latitude).put("lon", l.longitude).put("acc", if (l.hasAccuracy()) l.accuracy.toDouble() else 99.0)
    /** «approx»: solo la zona aproximada, que no sirve para una ruta. */
    private fun permission(): String {
        if (Gps.precise(context)) return "granted"
        val s = getPermissionState("place"); val rough = context.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED
        return if (rough) "approx" else if (s == PermissionState.DENIED || asked) "denied" else "prompt"
    }

    @PluginMethod fun get(call: PluginCall) = call.resolve(state())
    /** Lo grabado, línea a línea. `from`: cuántas tiene ya la interfaz. */
    @PluginMethod fun read(call: PluginCall) = call.resolve(state().put("lines", store.lines().drop(call.getInt("from") ?: 0).joinToString("\n")))

    /** Pide el permiso. Si Android ya no deja preguntar, abre los ajustes de la aplicación. */
    @PluginMethod
    fun allow(call: PluginCall) {
        val p = permission(); if (p == "granted") return call.resolve(state())
        if (p == "denied" || (p == "approx" && asked)) { details(); return call.resolve(state()) }
        requestPermissionForAlias("place", call, "answered")
    }
    @PermissionCallback fun answered(call: PluginCall) { asked = true; if (watching) early.start(); call.resolve(state()) }

    /** Busca los satélites mientras se está en la pantalla de correr, antes de empezar. */
    @PluginMethod
    fun watch(call: PluginCall) { watching = call.getBoolean("on", false) == true; activity.runOnUiThread { if (watching && !RouteService.running) early.start() else early.stop(); call.resolve(state()) } }

    /** Empieza de cero: el cronómetro también. */
    @PluginMethod
    fun start(call: PluginCall) {
        val id = call.getString("id"); if (id == null || !Gps.precise(context)) return call.reject("Falta el permiso de ubicación")
        activity.runOnUiThread { early.stop(); watching = false; store.begin(id, call.getString("kind") ?: "outdoor"); clock.update { t, n -> t.hide().toggle(n) }; RouteService.start(context); call.resolve(state()) }
    }
    /** Deja de grabar. Lo grabado se queda hasta `clear`. */
    @PluginMethod
    fun finish(call: PluginCall) { activity.runOnUiThread { clock.update { t, n -> if (t.running) t.toggle(n) else t }; RouteService.stop(context); store.end(clock.read().acc); clock.update { t, _ -> t }; call.resolve(state().put("lines", store.lines().joinToString("\n"))) } }
    /** La interfaz ya la ha guardado, o no la quiere. Si dice cuál y ya se está grabando otra, no se toca. */
    @PluginMethod
    fun clear(call: PluginCall) { val id = call.getString("id"); activity.runOnUiThread { if (id == null || id == store.id) { RouteService.stop(context); store.clear(); clock.update { t, _ -> t } }; call.resolve(state()) } }

    /** Los ajustes de la ubicación del móvil. */
    @PluginMethod fun settings(call: PluginCall) { activity.startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)); call.resolve() }
    /** La ficha de la aplicación, donde está el ahorro de batería en todas las marcas. */
    @PluginMethod fun battery(call: PluginCall) { details(); call.resolve() }
    private fun details() = activity.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))
}
