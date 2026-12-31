package io.github.davidverduin.gymtracker

import android.content.Context
import java.io.File
import java.io.FileOutputStream

/**
 * La ruta que se está grabando. Cada punto se escribe en un fichero al llegar: si Android cierra la aplicación, lo grabado sigue ahí.
 * Una línea por punto (`Fix.line`) y una `x` por cada pausa. No se borra hasta que la interfaz confirma que la ha guardado.
 */
class RouteStore(context: Context) {
    private val prefs = context.getSharedPreferences("ruta", Context.MODE_PRIVATE)
    private val file = File(context.filesDir, "ruta.txt")

    /** El ejercicio de la sesión al que pertenece, o nulo si no hay ninguna. */
    val id: String? get() = prefs.getString("id", null)
    val kind: String get() = prefs.getString("kind", null) ?: "outdoor"
    /** Falso cuando ya se ha terminado y solo falta que la interfaz la recoja. */
    val open: Boolean get() = prefs.getBoolean("open", false)
    /** Metros entre el nivel del mar y la altura que da el GPS, que en España son unos cincuenta de más. */
    var sea: Double?
        get() = prefs.getString("sea", null)?.toDoubleOrNull()
        set(v) { prefs.edit().putString("sea", v.toString()).commit() }

    fun begin(id: String, kind: String) = synchronized(LOCK) { file.delete(); prefs.edit().clear().putString("id", id).putString("kind", kind).putBoolean("open", true).commit() }
    /** Milisegundos de cronómetro al terminar: el cronómetro puede volver a usarse antes de que la interfaz recoja la ruta. */
    val elapsed: Long get() = prefs.getLong("elapsed", 0)
    fun end(elapsed: Long) = synchronized(LOCK) { prefs.edit().putBoolean("open", false).putLong("elapsed", elapsed).commit() }
    fun clear() = synchronized(LOCK) { prefs.edit().clear().commit(); file.delete() }

    /** Una vez escrita la tiene el sistema: no se pierde aunque el proceso muera justo después. */
    fun add(line: String) = synchronized(LOCK) { FileOutputStream(file, true).use { it.write("$line\n".toByteArray()) } }
    /** Solo líneas enteras: la última puede haberse quedado a medias. */
    fun lines(): List<String> = synchronized(LOCK) { if (!file.exists()) emptyList() else file.readText().substringBeforeLast('\n', "").let { if (it.isEmpty()) emptyList() else it.split('\n') } }

    companion object { private val LOCK = Any() }
}
