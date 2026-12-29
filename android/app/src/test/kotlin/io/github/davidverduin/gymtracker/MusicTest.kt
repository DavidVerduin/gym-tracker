package io.github.davidverduin.gymtracker

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MusicTest {
    @Test fun `manda la que suena, y si no suena ninguna, la última que se manejó`() {
        assertEquals("b", choose(listOf("a", "b"), "a") { it == "b" })
        assertEquals("b", choose(listOf("a", "b"), "b") { false })
        assertEquals("a", choose(listOf("a", "b"), "otra") { false })
        assertEquals(null, choose(emptyList<String>(), "a") { true })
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
