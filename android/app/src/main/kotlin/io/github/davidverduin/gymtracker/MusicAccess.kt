package io.github.davidverduin.gymtracker

import android.service.notification.NotificationListenerService

/**
 * Android solo deja ver y manejar la música de otras aplicaciones a quien tiene acceso a las notificaciones. Esta clase es ese permiso y nada más:
 * no lee ni guarda ninguna, y el manifiesto le pide a Android que tampoco se las entregue.
 */
class MusicAccess : NotificationListenerService()
