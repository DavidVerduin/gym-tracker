package io.github.davidverduin.gymtracker

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MusicTest {
    @Test fun `manda la que suena, y si no suena ninguna, la última que se manejó`() {
        assertEquals("b", choose(listOf("a", "b"), "a") { it == "b" })
        assertEquals("b", choose(listOf("a", "b"), "b") { false })
        assertEquals("a", choose(listOf("a", "b"), "otra") { false })
        assertEquals(null, choose(emptyList<String>(), "a") { true })
    }

    @Test fun `T21-C5 · el avance normal de la canción no cuenta como un cambio`() {
        val told = Progress(10_000, 1_000_000, 1f, 200_000)
        assertTrue(told.follows(told)); assertTrue("treinta segundos después va treinta segundos más allá", Progress(40_000, 1_030_000, 1f, 200_000).follows(told)); assertTrue("con el pequeño desfase de cada aviso", Progress(40_600, 1_030_000, 1f, 200_000).follows(told))
        assertTrue("a doble velocidad", Progress(70_000, 1_030_000, 2f, 200_000).follows(told.copy(speed = 2f)))
        assertFalse("salta hacia delante", Progress(90_000, 1_030_000, 1f, 200_000).follows(told)); assertFalse("vuelve a empezar", Progress(0, 1_030_000, 1f, 200_000).follows(told))
        assertFalse("se para", Progress(40_000, 1_030_000, 0f, 200_000).follows(told)); assertFalse("es otra canción", Progress(40_000, 1_030_000, 1f, 180_000).follows(told)); assertFalse("antes no se sabía", told.follows(null))
        val still = told.copy(speed = 0f); assertTrue("en pausa no avanza", still.copy(at = 1_500_000).follows(still))
    }

    @Test fun `T03-C5 · el permiso de notificaciones no lee ni guarda ninguna`() {
        assertEquals("MusicAccess tiene que seguir vacía", emptyList<String>(), MusicAccess::class.java.declaredMethods.map { it.name })
        val code = File("src/main/kotlin").walk().filter { it.isFile }.associate { it.name to it.readText() }
        assertTrue(code.keys.containsAll(listOf("MusicAccess.kt", "MusicPlugin.kt")))
        for ((name, text) in code) for (word in listOf("StatusBarNotification", "activeNotifications", "getActiveNotifications", "snoozedNotifications", "onNotificationPosted", "RankingMap")) assertTrue("$name usa $word", word !in text)
        val service = File("src/main/AndroidManifest.xml").readText().substringAfter(".MusicAccess").substringBefore("</service>")
        assertTrue("Android no debe entregarle ningún tipo de notificación", "disabled_filter_types\" android:value=\"conversations|alerting|silent|ongoing\"" in service)
    }
}
