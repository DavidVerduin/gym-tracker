package io.github.davidverduin.gymtracker

import android.os.Bundle
import androidx.activity.OnBackPressedCallback
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(TimerPlugin::class.java)
        registerPlugin(MusicPlugin::class.java)
        registerPlugin(ScreenPlugin::class.java)
        registerPlugin(VersionPlugin::class.java)
        super.onCreate(savedInstanceState)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) { override fun handleOnBackPressed() = back() })
    }

    /** «Atrás» cierra lo último que se abrió. En la pantalla principal deja la aplicación en segundo plano, como el botón de inicio: nunca la cierra. */
    private fun back() {
        val web = bridge.webView
        web.evaluateJavascript("!!window.gymBack?.()") { done -> if (done != "true") { if (web.canGoBack()) web.goBack() else moveTaskToBack(true) } }
    }
}
