package ee.tabasalu.lumi

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var startAfterPermission = false
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private var pageReady = false
    private var pendingImport: String? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = true
        @Suppress("DEPRECATION")
        web.settings.allowFileAccessFromFileURLs = true
        web.settings.userAgentString = web.settings.userAgentString + " TabasaluLumi/1"
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView?, cb: ValueCallback<Array<Uri>>?, params: FileChooserParams?): Boolean {
                fileCb?.onReceiveValue(null)
                fileCb = cb
                val pick = Intent(Intent.ACTION_GET_CONTENT).apply { addCategory(Intent.CATEGORY_OPENABLE); type = "*/*" }
                return try { startActivityForResult(Intent.createChooser(pick, "Vali raja fail"), 7); true } catch (e: Exception) { fileCb = null; false }
            }
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
                val u = req.url
                if (u.scheme == "file") return false
                startActivity(Intent(Intent.ACTION_VIEW, u)); return true
            }
            override fun onPageFinished(view: WebView?, url: String?) {
                pageReady = true
                pendingImport?.let { pendingImport = null; deliverImport(it) }
            }
        }
        web.addJavascriptInterface(Bridge(), "Native")
        web.loadUrl("file:///android_asset/www/index.html")
        handleIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntent(intent)
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 7) {
            val u = data?.data
            fileCb?.onReceiveValue(if (resultCode == RESULT_OK && u != null) arrayOf(u) else null)
            fileCb = null
        }
    }

    private fun handleIntent(i: Intent?) {
        if (i == null) return
        try {
            var text: String? = null
            val uri: Uri? = when (i.action) {
                Intent.ACTION_VIEW -> i.data
                Intent.ACTION_SEND -> {
                    @Suppress("DEPRECATION")
                    val s = i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
                    if (s == null) text = i.getStringExtra(Intent.EXTRA_TEXT)
                    s
                }
                else -> null
            }
            if (uri != null) {
                text = contentResolver.openInputStream(uri)?.use { s -> s.readBytes().take(8_000_000).toByteArray().toString(Charsets.UTF_8) }
            }
            if (text != null && text.contains("radar")) {
                i.action = null
                if (pageReady) deliverImport(text) else pendingImport = text
            }
        } catch (e: Exception) {
            js("window.nativeImportError&&window.nativeImportError(" + JSONObject.quote(e.message ?: "") + ")")
        }
    }

    private fun deliverImport(text: String) {
        js("window.nativeImport&&window.nativeImport(" + JSONObject.quote(text) + ")")
    }

    private fun hasLocation() = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun startService() {
        if (!hasLocation()) {
            startAfterPermission = true
            val perms = mutableListOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
            if (Build.VERSION.SDK_INT >= 33) perms.add(Manifest.permission.POST_NOTIFICATIONS)
            requestPermissions(perms.toTypedArray(), 1)
            return
        }
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 2)
        }
        ContextCompat.startForegroundService(this, Intent(this, LocationService::class.java))
        js("window.nativeGps&&window.nativeGps('on')")
    }

    override fun onRequestPermissionsResult(code: Int, perms: Array<out String>, res: IntArray) {
        super.onRequestPermissionsResult(code, perms, res)
        if (code == 1) {
            if (hasLocation() && startAfterPermission) { startAfterPermission = false; startService() }
            else js("window.nativeGps&&window.nativeGps('denied')")
        }
    }

    private fun stopService() {
        startService(Intent(this, LocationService::class.java).setAction("STOP"))
        js("window.nativeGps&&window.nativeGps('off')")
    }

    private fun js(code: String) = runOnUiThread { web.evaluateJavascript(code, null) }

    override fun onResume() { super.onResume(); js("window.nativeResume&&window.nativeResume()") }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() { if (web.canGoBack()) web.goBack() else moveTaskToBack(true) }

    inner class Bridge {
        @JavascriptInterface fun start() { runOnUiThread { startService() } }
        @JavascriptInterface fun stop() { runOnUiThread { stopService() } }
        @JavascriptInterface fun isRunning(): Boolean = LocationService.running
        @JavascriptInterface fun take(): String = PointStore.take(this@MainActivity)
        @JavascriptInterface fun saveState(key: String, json: String): Boolean {
            if (!key.matches(Regex("[a-z]+"))) return false
            return try {
                val dir = this@MainActivity.filesDir
                val tmp = java.io.File(dir, "state_$key.tmp")
                tmp.writeText(json, Charsets.UTF_8)
                tmp.renameTo(java.io.File(dir, "state_$key.json"))
            } catch (e: Exception) { false }
        }
        @JavascriptInterface fun loadState(key: String): String {
            if (!key.matches(Regex("[a-z]+"))) return ""
            return try {
                val f = java.io.File(this@MainActivity.filesDir, "state_$key.json")
                if (f.exists()) f.readText(Charsets.UTF_8) else ""
            } catch (e: Exception) { "" }
        }
        @JavascriptInterface fun deviceId(): String = try {
            android.provider.Settings.Secure.getString(this@MainActivity.contentResolver, android.provider.Settings.Secure.ANDROID_ID) ?: ""
        } catch (e: Exception) { "" }
        @JavascriptInterface fun setLive(topic: String, name: String, id: String) {
            getSharedPreferences("live", android.content.Context.MODE_PRIVATE).edit().putString("topic", topic).putString("name", name).putString("id", id).apply()
        }
        @JavascriptInterface fun keepScreen(on: Boolean) {
            runOnUiThread {
                if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
        }
        /** files: JSON [{name, content, mime}] – jagab failid (e-post, Drive jne). */
        @JavascriptInterface fun share(files: String, title: String) {
            try {
                val arr = JSONArray(files)
                val dir = File(cacheDir, "share").apply { mkdirs(); listFiles()?.forEach { it.delete() } }
                val uris = ArrayList<Uri>()
                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    val f = File(dir, o.getString("name"))
                    f.writeText(o.getString("content"))
                    uris.add(FileProvider.getUriForFile(this@MainActivity, "ee.tabasalu.lumi.files", f))
                }
                val it = Intent(if (uris.size > 1) Intent.ACTION_SEND_MULTIPLE else Intent.ACTION_SEND).apply {
                    type = "*/*"
                    if (uris.size > 1) putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris) else putExtra(Intent.EXTRA_STREAM, uris[0])
                    putExtra(Intent.EXTRA_SUBJECT, title)
                    putExtra(Intent.EXTRA_TEXT, title)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                runOnUiThread { startActivity(Intent.createChooser(it, "Saada töökord")) }
            } catch (e: Exception) {
                js("alert('Jagamine ebaõnnestus: ' + ${JSONArray().put(e.message ?: "").toString()}[0])")
            }
        }
    }
}
