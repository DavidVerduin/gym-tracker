package io.github.davidverduin.gymtracker

import android.content.Intent
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Los enlaces `ogagym://`: la web de la invitación los usa para seguir en la aplicación, con la dirección y el código puestos. */
@CapacitorPlugin(name = "Link")
class LinkPlugin : Plugin() {
    override fun load() { if ((activity as MainActivity).fresh) take(activity.intent) }

    override fun handleOnNewIntent(intent: Intent) = take(intent)

    /** Abre el menú de compartir de Android con ese texto. */
    @PluginMethod
    fun share(call: PluginCall) {
        activity.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, call.getString("text")), null))
        call.resolve()
    }

    /** Se avisa una sola vez: Android vuelve a dar el mismo enlace al abrir desde las recientes. La interfaz puede no haber cargado aún, así que el aviso espera a que lo pida. */
    private fun take(intent: Intent) {
        val url = intent.data?.takeIf { it.scheme == "ogagym" && intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY == 0 } ?: return
        intent.data = null
        notifyListeners("open", JSObject().put("url", url.toString()), true)
    }
}
