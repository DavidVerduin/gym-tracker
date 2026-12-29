package io.github.davidverduin.gymtracker

import android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Mantiene la pantalla encendida mientras la aplicación esté delante. No necesita permisos y Android lo quita solo al salir de ella. */
@CapacitorPlugin(name = "Screen")
class ScreenPlugin : Plugin() {
    @PluginMethod
    fun awake(call: PluginCall) {
        val on = call.getBoolean("on", false) == true
        activity.runOnUiThread { if (on) activity.window.addFlags(FLAG_KEEP_SCREEN_ON) else activity.window.clearFlags(FLAG_KEEP_SCREEN_ON); call.resolve() }
    }
}
