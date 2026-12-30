package io.github.davidverduin.gymtracker

import android.graphics.Color
import android.view.View
import android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsCompat.Type
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.WebViewListener
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "Screen")
class ScreenPlugin : Plugin() {
    private var covered = Insets.NONE

    /**
     * La interfaz ocupa la pantalla entera, también detrás de las barras del sistema, en cualquier Android y con cualquier WebView. Capacitor solo lo hace desde Android 15
     * y desde el WebView 140, así que eso suyo está apagado en `capacitor.config.json`: con dos maneras, la del móvil de verdad no sería la que se prueba.
     */
    override fun load() {
        activity.enableEdgeToEdge()
        ViewCompat.setOnApplyWindowInsetsListener(activity.window.decorView, ::fit)
        // La animación de inicio empieza donde acaba la pantalla de arranque de Android: hasta que la interfaz pinta, detrás está la misma mancuerna.
        bridge.webView.setBackgroundColor(Color.TRANSPARENT); (bridge.webView.parent as? View)?.setBackgroundResource(R.drawable.arranque)
        bridge.webView.addJavascriptInterface(Start((activity as MainActivity).fresh), "OgagymStart")
        bridge.addWebViewListener(object : WebViewListener() { override fun onPageCommitVisible(view: WebView, url: String) = tell() })
    }

    /** El teclado sí le quita sitio a la interfaz. De lo que tapan las barras solo se le avisa. */
    private fun fit(window: View, all: WindowInsetsCompat): WindowInsetsCompat {
        val bars = Type.systemBars() or Type.displayCutout(); val keyboard = if (all.isVisible(Type.ime())) all.getInsets(Type.ime()).bottom else 0
        window.setPadding(0, 0, 0, keyboard); covered = all.getInsets(bars).let { Insets.of(it.left, it.top, it.right, maxOf(0, it.bottom - keyboard)) }; tell()
        return WindowInsetsCompat.Builder(all).setInsets(bars, covered).build()
    }

    /** Las mismas variables que pone Capacitor. */
    private fun tell() {
        val density = context.resources.displayMetrics.density
        val css = listOf("top" to covered.top, "right" to covered.right, "bottom" to covered.bottom, "left" to covered.left).joinToString("") { (side, px) -> "s.setProperty('--safe-area-inset-$side','${(px / density).toInt()}px');" }
        bridge.webView.evaluateJavascript("{const s=document.documentElement?.style;if(s){$css}}", null)
    }

    /** Mantiene la pantalla encendida mientras la aplicación esté delante. No necesita permisos y Android lo quita solo al salir de ella. */
    @PluginMethod
    fun awake(call: PluginCall) {
        val on = call.getBoolean("on", false) == true
        activity.runOnUiThread { if (on) activity.window.addFlags(FLAG_KEEP_SCREEN_ON) else activity.window.clearFlags(FLAG_KEEP_SCREEN_ON); call.resolve() }
    }
}

/** Lo que la animación de inicio necesita saber antes de que cargue nada más. */
private class Start(private val fresh: Boolean) {
    @JavascriptInterface
    fun fresh() = fresh
}
