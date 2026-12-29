package io.github.davidverduin.gymtracker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Los botones de la notificación, y lo que obliga a volver a ponerla: encender el móvil, cambiarle la hora o actualizar la aplicación. */
class TimerReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val store = TimerStore(context)
        when (intent.action) {
            TOGGLE -> store.update { t, n -> t.toggle(n) }
            RESET -> store.update { t, n -> t.reset(n) }
            Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_TIME_CHANGED, Intent.ACTION_MY_PACKAGE_REPLACED -> store.update { t, n -> t.rebase(n) }
        }
    }

    companion object {
        const val TOGGLE = "io.github.davidverduin.gymtracker.ALTERNAR"
        const val RESET = "io.github.davidverduin.gymtracker.REINICIAR"
    }
}
