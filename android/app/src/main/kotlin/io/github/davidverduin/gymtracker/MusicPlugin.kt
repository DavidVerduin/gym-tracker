package io.github.davidverduin.gymtracker

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.graphics.Bitmap
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import androidx.core.app.NotificationManagerCompat
import androidx.core.graphics.scale
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.ByteArrayOutputStream
import kotlin.math.abs

/** De varias aplicaciones de música, manda la que suena; si ninguna suena, la última que se manejó desde aquí, y si no, la primera que da Android: la más reciente. */
fun <T> choose(all: List<T>, last: T?, playing: (T) -> Boolean): T? = all.firstOrNull(playing) ?: all.firstOrNull { it == last } ?: all.firstOrNull()

/** Por dónde va una canción: en el momento `at` iba por `position`, y desde entonces avanza a `speed`, que es 0 si está parada. En milisegundos. */
data class Progress(val position: Long, val at: Long, val speed: Float, val duration: Long) {
    private fun on(t: Long) = position + ((t - at) * speed).toLong()
    /** Es el avance normal de `o`: nadie ha pausado ni saltado a otro punto. */
    fun follows(o: Progress?) = o != null && speed == o.speed && duration == o.duration && abs(o.on(at) - position) < 1000
}

/** Lo que suena en el móvil, sea de la aplicación que sea, para la interfaz. Todo ocurre en el hilo principal. */
@CapacitorPlugin(name = "Music")
class MusicPlugin : Plugin() {
    private val sessions by lazy { context.getSystemService(MediaSessionManager::class.java) }
    private val access by lazy { ComponentName(context, MusicAccess::class.java) }
    private val main = Handler(Looper.getMainLooper())
    private var heard = emptyList<MediaController>()
    private var watching = false
    private var last: String? = null
    private var told = ""
    private var toldAt: Progress? = null
    private var art: Bitmap? = null
    private var cover: String? = null

    private val changed = MediaSessionManager.OnActiveSessionsChangedListener { hear(it ?: emptyList()) }
    private val callback = object : MediaController.Callback() {
        override fun onPlaybackStateChanged(state: PlaybackState?) = tell()
        override fun onMetadataChanged(metadata: MediaMetadata?) = tell()
    }

    override fun handleOnResume() { main.post { watch(); tell() } } // puede volver de dar el permiso en los ajustes
    override fun handleOnDestroy() { forget() }

    private fun allowed() = context.packageName in NotificationManagerCompat.getEnabledListenerPackages(context)

    private fun watch() {
        if (!allowed()) return forget()
        try {
            if (!watching) { sessions.addOnActiveSessionsChangedListener(changed, access, main); watching = true }
            hear(sessions.getActiveSessions(access))
        } catch (_: SecurityException) { forget() } // el permiso se acaba de quitar
    }
    private fun hear(now: List<MediaController>) { heard.forEach { it.unregisterCallback(callback) }; heard = now; heard.forEach { it.registerCallback(callback, main) }; tell() }
    private fun forget() { if (watching) sessions.removeOnActiveSessionsChangedListener(changed); watching = false; heard.forEach { it.unregisterCallback(callback) }; heard = emptyList() }

    private fun playing(c: MediaController) = c.playbackState?.state in setOf(PlaybackState.STATE_PLAYING, PlaybackState.STATE_BUFFERING, PlaybackState.STATE_SKIPPING_TO_NEXT, PlaybackState.STATE_SKIPPING_TO_PREVIOUS)
    private fun title(c: MediaController) = c.metadata?.run { getString(MediaMetadata.METADATA_KEY_TITLE) ?: getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE) }?.takeIf { it.isNotBlank() }
    /** Sin título ni sonido no es música: las llamadas y algunos auriculares también abren una sesión. */
    private fun current() = heard.filter { playing(it) || title(it) != null }.let { l -> choose(l.map { it.packageName }.distinct(), last) { p -> l.any { it.packageName == p && playing(it) } }?.let { p -> l.firstOrNull { it.packageName == p && playing(it) } ?: l.first { it.packageName == p } } }

    private fun state(): JSObject {
        val c = current(); val out = JSObject().put("allowed", allowed()).put("playing", c != null && playing(c))
        if (c == null) return out
        val m = c.metadata
        return out.put("title", title(c)).put("artist", m?.run { getString(MediaMetadata.METADATA_KEY_ARTIST) ?: getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST) ?: getString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE) })
            .put("cover", m?.run { getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART) ?: getBitmap(MediaMetadata.METADATA_KEY_ART) ?: getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON) }?.let(::small))
    }
    /** Nulo si no se sabe cuánto dura, como en una radio. */
    private fun progress(): Progress? {
        val c = current(); val s = c?.playbackState ?: return null; val length = c.metadata?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0
        if (length <= 0 || s.position < 0 || s.lastPositionUpdateTime <= 0) return null
        // Android lo cuenta desde que se encendió el móvil; la interfaz usa la hora.
        return Progress(s.position, System.currentTimeMillis() - SystemClock.elapsedRealtime() + s.lastPositionUpdateTime, if (s.state == PlaybackState.STATE_PLAYING) s.playbackSpeed else 0f, length)
    }
    private fun JSObject.with(p: Progress?) = if (p == null) this else put("progress", JSObject().put("position", p.position).put("at", p.at).put("speed", p.speed.toDouble()).put("duration", p.duration))
    /** La portada en pequeño, como la enseña la interfaz. La misma no se convierte dos veces. */
    private fun small(b: Bitmap): String? {
        if (b === art || (art != null && !b.isRecycled && b.sameAs(art))) return cover
        val bytes = ByteArrayOutputStream()
        b.scale(SIDE, SIDE).compress(Bitmap.CompressFormat.JPEG, 80, bytes)
        art = b; cover = "data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
        return cover
    }
    /** Avisa a la interfaz solo si cambia algo de lo que enseña: Android avisa también de cada avance de la canción, que la interfaz ya calcula sola. */
    private fun tell() {
        val s = state(); val text = s.toString(); val p = progress()
        if (text == told && (p == toldAt || p?.follows(toldAt) == true)) return
        told = text; toldAt = p; notifyListeners("change", s.with(p))
    }

    private fun order(call: PluginCall, f: (MediaController) -> Unit) = main.post { current()?.let { last = it.packageName; f(it) }; call.resolve() }

    @PluginMethod fun get(call: PluginCall) { main.post { watch(); call.resolve(state().with(progress())) } }
    @PluginMethod fun toggle(call: PluginCall) { order(call) { if (playing(it)) it.transportControls.pause() else it.transportControls.play() } }
    @PluginMethod fun next(call: PluginCall) { order(call) { it.transportControls.skipToNext() } }
    @PluginMethod fun previous(call: PluginCall) { order(call) { it.transportControls.skipToPrevious() } }

    /** Abre la aplicación que suena o, si no hay ninguna, Spotify. Sin Spotify instalado, su web. */
    @PluginMethod
    fun open(call: PluginCall) = main.post {
        val app = current()?.packageName ?: SPOTIFY
        val intent = context.packageManager.getLaunchIntentForPackage(app) ?: context.packageManager.getLaunchIntentForPackage(SPOTIFY) ?: Intent(Intent.ACTION_VIEW, Uri.parse("https://open.spotify.com"))
        start(call, intent)
    }.let {}
    /** La pantalla donde se da el permiso. */
    @PluginMethod
    fun allow(call: PluginCall) {
        val direct = Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, access.flattenToString())
        val list = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        start(call, *(if (Build.VERSION.SDK_INT >= 30) arrayOf(direct, list) else arrayOf(list)))
    }
    /** La información de la aplicación, donde se quita el «ajuste restringido» de lo instalado fuera de la tienda. */
    @PluginMethod fun details(call: PluginCall) = start(call, Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))

    /** Prueba cada pantalla hasta que el móvil tenga una: no todos los fabricantes las traen todas. */
    private fun start(call: PluginCall, vararg options: Intent) {
        for (i in options) try { activity.startActivity(i); return call.resolve() } catch (_: ActivityNotFoundException) { /* la siguiente */ }
        call.reject("Este móvil no tiene esa pantalla")
    }

    private companion object { const val SPOTIFY = "com.spotify.music"; const val SIDE = 144 }
}
