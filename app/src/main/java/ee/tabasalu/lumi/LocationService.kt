package ee.tabasalu.lumi

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat

/** Esiplaanil töötav teenus, mis salvestab GPS-i ka siis, kui ekraan on lukus. */
class LocationService : Service(), LocationListener {
    companion object {
        @Volatile var running = false
        const val CHANNEL = "lumi_gps"
    }
    private var lm: LocationManager? = null
    private var wl: PowerManager.WakeLock? = null
    private var lastPub = 0L
    private var lastLoc: Location? = null
    private val exec = java.util.concurrent.Executors.newSingleThreadExecutor()

    override fun onBind(intent: Intent?): IBinder? = null

    @SuppressLint("MissingPermission")
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == "STOP") { stopSelf(); return START_NOT_STICKY }
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(NotificationChannel(CHANNEL, "Sõidu salvestamine", NotificationManager.IMPORTANCE_LOW))
        }
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n: Notification = NotificationCompat.Builder(this, CHANNEL)
            .setContentTitle("RADAR")
            .setContentText("Sõitu salvestatakse")
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setOngoing(true)
            .setContentIntent(open)
            .build()
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
        else startForeground(1, n)
        if (!running) {
            running = true
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "lumi:gps").also { it.acquire(12 * 60 * 60 * 1000L) }
            lm = getSystemService(Context.LOCATION_SERVICE) as LocationManager
            try {
                lm!!.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 2f, this)
            } catch (e: Exception) {
                try { lm!!.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 2000L, 5f, this) } catch (_: Exception) {}
            }
        }
        return START_STICKY
    }

    override fun onLocationChanged(loc: Location) {
        PointStore.add(this, loc.latitude, loc.longitude, if (loc.hasAccuracy()) loc.accuracy else 50f, loc.time)
        publishLive(loc)
    }

    /** Asukoha jagamine teistele traktoritele (ühine andmebaas), kuni iga 15 s. */
    private fun publishLive(loc: Location) {
        val now = System.currentTimeMillis()
        if (now - lastPub < 15000L) return
        val lp = lastLoc
        if (lp != null && lp.distanceTo(loc) < 10f && now - lastPub < 120000L) return
        val p = getSharedPreferences("live", Context.MODE_PRIVATE)
        val base = p.getString("topic", "") ?: ""
        if (!base.startsWith("https://")) return
        val id = p.getString("id", "") ?: ""
        if (id.isEmpty()) return
        lastPub = now
        lastLoc = Location(loc)
        val body = org.json.JSONObject()
            .put("id", id)
            .put("n", p.getString("name", ""))
            .put("la", Math.round(loc.latitude * 1e6) / 1e6)
            .put("lo", Math.round(loc.longitude * 1e6) / 1e6)
            .put("t", org.json.JSONObject().put(".sv", "timestamp"))
            .toString()
        val key = id.replace(Regex("[.#$\\[\\]/]"), "_")
        exec.execute {
            try {
                val c = java.net.URL("$base/loc/$key.json").openConnection() as java.net.HttpURLConnection
                c.requestMethod = "PUT"; c.doOutput = true; c.connectTimeout = 8000; c.readTimeout = 8000
                c.setRequestProperty("Content-Type", "application/json")
                c.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
                c.responseCode; c.disconnect()
            } catch (_: Exception) {}
        }
    }
    @Deprecated("old api") override fun onStatusChanged(p: String?, s: Int, e: Bundle?) {}
    override fun onProviderEnabled(p: String) {}
    override fun onProviderDisabled(p: String) {}

    override fun onDestroy() {
        running = false
        try { lm?.removeUpdates(this) } catch (_: Exception) {}
        try { if (wl?.isHeld == true) wl?.release() } catch (_: Exception) {}
        super.onDestroy()
    }
}
