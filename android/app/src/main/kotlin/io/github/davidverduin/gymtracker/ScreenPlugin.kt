package io.github.davidverduin.gymtracker

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.drawable.ColorDrawable
import android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
import androidx.core.content.ContextCompat
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "Screen")
class ScreenPlugin : Plugin() {
    private val behind = Behind()

    override fun load() { ContextCompat.getColor(context, R.color.fondo).let { behind.show(it, it) }; activity.window.setBackgroundDrawable(behind) }

    /** Mantiene la pantalla encendida mientras la aplicación esté delante. No necesita permisos y Android lo quita solo al salir de ella. */
    @PluginMethod
    fun awake(call: PluginCall) {
        val on = call.getBoolean("on", false) == true
        activity.runOnUiThread { if (on) activity.window.addFlags(FLAG_KEEP_SCREEN_ON) else activity.window.clearFlags(FLAG_KEEP_SCREEN_ON); call.resolve() }
    }

    /** Colores de detrás de las barras del sistema: hasta el WebView 140 la interfaz se queda entre ellas. */
    @PluginMethod
    fun paint(call: PluginCall) {
        val (top, bottom) = try { listOf("top", "bottom").map { Color.parseColor(call.getString(it)) } } catch (e: RuntimeException) { return call.reject("color no válido") }
        activity.runOnUiThread { behind.show(top, bottom); call.resolve() }
    }
}

/**
 * Fondo de la ventana en dos mitades; el cambio de una a otra cae detrás de la interfaz. Se pone una sola vez: ponerlo de nuevo borra los márgenes de la ventana y la interfaz da un salto.
 * Es un ColorDrawable porque Capacitor le da su color cada vez que cambia el estilo de las barras: a uno de estos solo le cambia el color, que aquí no se usa; a cualquier otro lo sustituye.
 */
private class Behind : ColorDrawable() {
    private var top = 0; private var bottom = 0; private val paint = Paint()
    fun show(top: Int, bottom: Int) { this.top = top; this.bottom = bottom; invalidateSelf() }
    override fun draw(canvas: Canvas) {
        val b = bounds; val half = b.exactCenterY()
        paint.color = top; canvas.drawRect(b.left.toFloat(), b.top.toFloat(), b.right.toFloat(), half, paint)
        paint.color = bottom; canvas.drawRect(b.left.toFloat(), half, b.right.toFloat(), b.bottom.toFloat(), paint)
    }
}
