package musica

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Bundle
import android.util.Log
import android.widget.TextView

class Front : Activity() {
    override fun onCreate(state: Bundle?) { super.onCreate(state); setContentView(TextView(this).apply { textSize = 30f; text = "Pantalla de ${getString(R.string.app)}" }) }
}

/** Uso: am start-foreground-service -n <paquete>/musica.Player --es orden play|pause. Las órdenes recibidas salen en el registro con la etiqueta «musica». */
class Player : Service() {
    private lateinit var session: MediaSession
    private val name by lazy { getString(R.string.app) }
    private var song = 1
    private var playing = false

    override fun onBind(intent: Intent?) = null
    override fun onCreate() {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("m", "Música", NotificationManager.IMPORTANCE_LOW))
        session = MediaSession(this, name).apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() = got("play") { playing = true }
                override fun onPause() = got("pause") { playing = false }
                override fun onSkipToNext() = got("next") { song++ }
                override fun onSkipToPrevious() = got("previous") { song-- }
            })
            isActive = true
        }
    }
    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        startForeground(1, Notification.Builder(this, "m").setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(name).setStyle(Notification.MediaStyle().setMediaSession(session.sessionToken)).build())
        intent?.getStringExtra("orden")?.let { playing = it == "play" }; show()
        return START_NOT_STICKY
    }
    override fun onDestroy() = session.release()

    private fun got(what: String, f: () -> Unit) { Log.i("musica", "$name $what"); f(); show() }
    private fun show() {
        val cover = Bitmap.createBitmap(300, 300, Bitmap.Config.ARGB_8888).apply { eraseColor(if (song % 2 == 0) Color.RED else Color.BLUE) }
        session.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, "Canción $song de $name").putString(MediaMetadata.METADATA_KEY_ARTIST, "Grupo $name").putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, cover).build())
        session.setPlaybackState(PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS)
            .setState(if (playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, 0, if (playing) 1f else 0f).build())
    }
}
