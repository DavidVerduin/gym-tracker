package io.github.davidverduin.gymtracker

import android.Manifest
import android.content.Intent
import android.os.Build
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback

/** El cronómetro, para la interfaz. */
@CapacitorPlugin(name = "Timer", permissions = [Permission(alias = "notice", strings = [Manifest.permission.POST_NOTIFICATIONS])])
class TimerPlugin : Plugin() {
    private val store by lazy { TimerStore(context) }

    override fun load() { TimerStore.listener = { notifyListeners("change", state()) } }
    override fun handleOnDestroy() { TimerStore.listener = null }

    /** `at`: a qué hora se ha mirado. Con el móvil ocupado tarda en llegar a la interfaz, y ese rato también cuenta. */
    private fun state(): JSObject { val t = store.read(); val n = store.now(); return JSObject().put("running", t.running).put("elapsed", t.elapsed(n)).put("at", n.wall).put("allowed", TimerNotice(context).allowed()) }
    private fun change(call: PluginCall, f: (Timer, Now) -> Timer) { store.update(f); call.resolve(state()) }

    @PluginMethod fun get(call: PluginCall) = call.resolve(state())
    @PluginMethod fun toggle(call: PluginCall) = change(call) { t, n -> t.toggle(n) }
    @PluginMethod fun reset(call: PluginCall) = change(call) { t, n -> t.reset(n) }
    /** Al terminar la sesión: a cero y sin notificación. */
    @PluginMethod fun hide(call: PluginCall) = change(call) { t, _ -> t.hide() }

    /** Pide permiso para la notificación. Si Android ya no deja preguntar, abre sus ajustes. */
    @PluginMethod
    fun allow(call: PluginCall) {
        val ask = Build.VERSION.SDK_INT >= 33 && getPermissionState("notice") != PermissionState.GRANTED && getPermissionState("notice") != PermissionState.DENIED
        if (ask) return requestPermissionForAlias("notice", call, "answered")
        if (!TimerNotice(context).allowed()) activity.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
        call.resolve(state())
    }

    @PermissionCallback
    fun answered(call: PluginCall) { store.update { t, _ -> t }; call.resolve(state()) }
}
