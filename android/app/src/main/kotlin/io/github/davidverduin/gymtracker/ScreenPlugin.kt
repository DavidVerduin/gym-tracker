package io.github.davidverduin.gymtracker

import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "Screen")
class ScreenPlugin : Plugin() {
    /** Mantiene la pantalla encendida mientras la aplicación esté delante. No necesita permisos y Android lo quita solo al salir de ella. */
    @PluginMethod
    fun awake(call: PluginCall) {
        val on = call.getBoolean("on", false) == true
        activity.runOnUiThread { if (on) activity.window.addFlags(FLAG_KEEP_SCREEN_ON) else activity.window.clearFlags(FLAG_KEEP_SCREEN_ON); call.resolve() }
    }

    /** Colores de detrás de las barras del sistema: hasta el WebView 140 la interfaz se queda entre ellas. El cambio de uno a otro cae detrás de la interfaz. */
    @PluginMethod
    fun paint(call: PluginCall) {
        val (top, bottom) = try { listOf("top", "bottom").map { Color.parseColor(call.getString(it)) } } catch (e: RuntimeException) { return call.reject("color no válido") }
        activity.runOnUiThread { activity.window.setBackgroundDrawable(GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(top, top, bottom, bottom))); call.resolve() }
    }
}
