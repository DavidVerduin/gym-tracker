package io.github.davidverduin.gymtracker

import android.os.Build
import android.os.Bundle
import androidx.activity.OnBackPressedCallback
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    /** Falso si Android había cerrado la aplicación por su cuenta y se está volviendo a ella. */
    var fresh = true
        private set

    override fun onCreate(savedInstanceState: Bundle?) {
        fresh = savedInstanceState == null
        registerPlugin(TimerPlugin::class.java)
        registerPlugin(MusicPlugin::class.java)
        registerPlugin(ScreenPlugin::class.java)
        registerPlugin(VersionPlugin::class.java)
        registerPlugin(LinkPlugin::class.java)
        registerPlugin(RoutePlugin::class.java)
        super.onCreate(savedInstanceState)
        // Android apagaría poco a poco el icono de arranque antes de enseñar la aplicación, y la mancuerna parpadearía: detrás ya está la misma.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) splashScreen.setOnExitAnimationListener { it.remove() }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) { override fun handleOnBackPressed() = back() })
    }

    /** «Atrás» cierra lo último que se abrió. En la pantalla principal deja la aplicación en segundo plano, como el botón de inicio: nunca la cierra. */
    private fun back() {
        val web = bridge.webView
        web.evaluateJavascript("!!window.gymBack?.()") { done -> if (done != "true") { if (web.canGoBack()) web.goBack() else moveTaskToBack(true) } }
    }
}
