package ee.tabasalu.lumi

import android.content.Context
import java.io.File

/** Asukohapunktid, mida teenus salvestab ja mida veebiliides ära võtab. Hoitakse ka failis, et need säiliksid. */
object PointStore {
    private val lock = Any()
    private var file: File? = null
    private val pending = ArrayList<String>()
    private var loaded = false

    private fun ensure(ctx: Context) {
        if (loaded) return
        val f = File(ctx.filesDir, "pending_points.csv")
        file = f
        if (f.exists()) f.readLines().filter { it.isNotBlank() }.forEach { pending.add(it) }
        loaded = true
    }

    fun add(ctx: Context, lat: Double, lon: Double, acc: Float, time: Long) {
        synchronized(lock) {
            ensure(ctx)
            val line = "%.6f,%.6f,%.1f,%d".format(java.util.Locale.US, lat, lon, acc, time)
            pending.add(line)
            try { file!!.appendText(line + "\n") } catch (_: Exception) {}
        }
    }

    /** Tagastab kõik ootel punktid JSON-massiivina ja tühjendab järjekorra. */
    fun take(ctx: Context): String {
        synchronized(lock) {
            ensure(ctx)
            if (pending.isEmpty()) return "[]"
            val sb = StringBuilder("[")
            pending.forEachIndexed { i, l -> if (i > 0) sb.append(','); sb.append('[').append(l).append(']') }
            sb.append(']')
            pending.clear()
            try { file!!.writeText("") } catch (_: Exception) {}
            return sb.toString()
        }
    }
}
