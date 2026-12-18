package com.ahdora.app.block

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.media.AudioManager
import android.net.Uri
import android.provider.Settings
import android.provider.Telephony
import android.telecom.TelecomManager
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * AHDORA app-blocking Accessibility Service.
 *
 * Enforces blocking by watching the foreground app. When blocking is active
 * and the foreground app is blocked, a full-screen overlay is shown.
 *
 * Two modes (both driven by the single "config" JSON blob in
 * SharedPreferences, written by the JS side via the AhdoraBlock
 * inline module — same PREFS_NAME, field names are the KEY_* values):
 *  - PRAYER: at namaz time, ALL apps are blocked (except the allowlist)
 *    until the user taps "Haan, maine namaz padh li", which records that
 *    prayer as prayed for today and removes the overlay.
 *  - SLEEP: during the sleep window, only the user-picked blocked apps
 *    are blocked (YouTube is exempt only if the user allowed it).
 *  - STUDY: while a Focus (Pomodoro) session is running, only the
 *    user-picked blocked apps are blocked; the block lifts itself
 *    when the session's end time passes, even if the app is closed.
 *
 * Precedence when windows overlap: prayer, then study, then sleep.
 *
 * Never blocked: see BlockPolicy.ESSENTIAL plus this phone's default dialer,
 * SMS app and launcher. Nothing is blocked while a phone call is ringing or
 * active. Keyboard and System UI windows never change the block state.
 *
 * Requires the user to enable this service in
 * Settings > Accessibility > AHDORA App Block, plus Usage Access and
 * "Display over other apps" for the overlay. It does NOT run in Expo Go.
 */
class AhdoraBlockService : AccessibilityService() {

  companion object {
    const val PREFS_NAME = "ahdora_block"
    const val KEY_BLOCKING_ENABLED = "blocking_enabled"
    const val KEY_PRAYER_BLOCK_ENABLED = "prayer_block_enabled"
    const val KEY_SLEEP_BLOCK_ENABLED = "sleep_block_enabled"
    const val KEY_STUDY_BLOCK_ENABLED = "study_block_enabled"
    const val KEY_STUDY_ACTIVE = "study_active"
    const val KEY_STUDY_END = "study_end"
    const val KEY_BLOCKED_PACKAGES = "blocked_packages"
    const val KEY_YOUTUBE_ALLOWED = "youtube_allowed"
    const val KEY_SHORT_VIDEO_MODE = "short_video_mode"
    const val KEY_PRAYER_TIMES = "prayer_times"
    const val KEY_PRAYER_NAMES = "prayer_names"
    const val KEY_PRAYER_DATE = "prayer_date"
    const val KEY_PRAYER_TIMES_TOMORROW = "prayer_times_tomorrow"
    const val KEY_PRAYER_NAMES_TOMORROW = "prayer_names_tomorrow"
    const val KEY_PRAYER_GRACE_MIN = "prayer_grace_min"
    const val KEY_SLEEP_START = "sleep_start"
    const val KEY_SLEEP_END = "sleep_end"
    const val KEY_PRAYED = "prayed"

    const val PKG_AHDORA = "com.ahdora.app"
    const val PKG_YOUTUBE = "com.google.android.youtube"

    private const val DEFAULT_GRACE_MIN = 30
  }

  private var windowManager: WindowManager? = null
  private var overlayView: View? = null
  private var overlayMode: String? = null // "prayer", "sleep" or "study"
  private var overlayPrayerName: String? = null
  /**
   * Uptime (ms) when the overlay was last added. Adding the overlay
   * itself fires a TYPE_WINDOW_STATE_CHANGED event for OUR OWN
   * package (com.ahdora.app) — and removing it fires another one
   * when the blocked app regains focus. Without a guard, evaluate()
   * sees our own package (always allowed) and tears the overlay
   * down, the blocked app fires again, and the overlay is rebuilt
   * — a visible flicker/glitch loop on every blocked app, exactly
   * what the user reported on WhatsApp at sleep time. Events from
   * our own package within GRACE_MS of showing the overlay are the
   * overlay's own echo and are ignored; a genuine switch to AHDORA
   * after that still removes it (see onAccessibilityEvent).
   */
  private var overlayShownAt: Long = 0L
  private val overlayGraceMs: Long = 5000L
  /** Last foreground package seen, for the periodic re-check below. */
  private var lastPkg: String? = null
  private val handler = Handler(Looper.getMainLooper())
  /** AudioManager.OnModeChangedListener on Android 12+, else null. */
  private var callModeListener: Any? = null
  /**
   * Re-evaluate the block the moment the schedule changes. Every
   * schedule save (Sleep screen, App Block screen, Onboarding,
   * startup sync) rewrites the single "config" blob in the same
   * SharedPreferences the service reads — this listener fires on
   * that write and re-evaluates the last foreground app on the
   * main thread at once. Before it, a changed schedule only took
   * effect on the next window-change event or the periodic
   * re-check, so a block the user had just edited away stayed
   * stuck on. (Listener callbacks can arrive on the writer's
   * thread, so the evaluate is posted to the main handler —
   * WindowManager calls must be on the main thread.)
   */
  private val configListener =
    SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
      if (key == "config") {
        handler.post {
          try {
            lastPkg?.let { evaluate(it) }
          } catch (_: Exception) {
            // Never crash the service on a re-check failure.
          }
        }
      }
    }
  /**
   * Accessibility events only fire when the foreground window CHANGES.
   * Without this, blocking would never start if the user is already
   * inside a blocked app when the sleep window (or a prayer lock)
   * begins, and a sleep overlay would never lift when the window
   * ends while the app is still in front. Re-evaluate the last
   * foreground package every 30 seconds so time-based windows are
   * enforced and released even with no window change. (30s, not
   * 60s: a block that should have lifted — window ended, schedule
   * changed — must not linger a full minute.)
   */
  private val recheckRunnable = object : Runnable {
    override fun run() {
      try {
        lastPkg?.let { evaluate(it) }
      } catch (_: Exception) {
        // Never crash the service on a re-check failure.
      }
      handler.postDelayed(this, 30_000L)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    prefs().registerOnSharedPreferenceChangeListener(configListener)
    handler.postDelayed(recheckRunnable, 30_000L)
    // Lift the block the moment a call starts ringing, and put it back
    // when the call ends, without waiting for the 30s re-check.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      try {
        val listener = AudioManager.OnModeChangedListener {
          handler.post {
            try {
              lastPkg?.let { evaluate(it) }
            } catch (_: Exception) {
            }
          }
        }
        (getSystemService(AUDIO_SERVICE) as AudioManager)
          .addOnModeChangedListener(mainExecutor, listener)
        callModeListener = listener
      } catch (_: Exception) {
        // The 30s re-check still covers calls.
      }
    }
  }

  private fun keyboardPackage(): String? = try {
    Settings.Secure.getString(contentResolver, Settings.Secure.DEFAULT_INPUT_METHOD)
      ?.substringBefore('/')
      ?.takeIf { it.isNotEmpty() }
  } catch (_: Exception) {
    null
  }

  private fun deviceDefaults(): Set<String> {
    val out = mutableSetOf<String>()
    try {
      (getSystemService(TELECOM_SERVICE) as? TelecomManager)?.defaultDialerPackage?.let { out.add(it) }
    } catch (_: Exception) {
    }
    try {
      Telephony.Sms.getDefaultSmsPackage(this)?.let { out.add(it) }
    } catch (_: Exception) {
    }
    try {
      val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
      packageManager.resolveActivity(home, 0)?.activityInfo?.packageName?.let { out.add(it) }
    } catch (_: Exception) {
    }
    return out
  }

  private fun isCallActive(): Boolean = try {
    val mode = (getSystemService(AUDIO_SERVICE) as AudioManager).mode
    mode == AudioManager.MODE_RINGTONE || mode == AudioManager.MODE_IN_CALL
  } catch (_: Exception) {
    false
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) return
    val pkg = event.packageName?.toString() ?: return
    if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED) {
      // Content events are only used for the Reels / Shorts check.
      if (pkg in ShortVideoPolicy.PACKAGES) checkShortVideo(pkg)
      return
    }
    if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    if (pkg in ShortVideoPolicy.PACKAGES) checkShortVideo(pkg)
    // A keyboard or System UI window opening is not the user leaving the
    // app underneath: keep both the overlay and lastPkg as they are.
    if (BlockPolicy.classify(pkg, keyboardPackage(), deviceDefaults()) == BlockPolicy.Action.IGNORE) return
    lastPkg = pkg
    // Our own package: when the overlay is showing, an event from
    // com.ahdora.app within a few seconds of the overlay appearing
    // is the overlay's own echo (see overlayShownAt) — evaluating
    // it would tear the overlay down and start the flicker loop.
    // After the grace window, a genuine switch to AHDORA still
    // evaluates normally and lifts the overlay.
    if (pkg == PKG_AHDORA && overlayView != null &&
      android.os.SystemClock.uptimeMillis() - overlayShownAt < overlayGraceMs
    ) {
      return
    }
    try {
      evaluate(pkg)
    } catch (_: Exception) {
      // Never crash the service on a bad event; blocking just skips this time.
    }
  }

  private var lastShortCheck = 0L
  private var lastShortBack = 0L

  /**
   * If the Reels / Shorts screen of YouTube or Instagram is open and the
   * user turned this on, press Back once (leaving the short-video feed,
   * the rest of the app stays usable). Looks at view ids only, a bounded
   * number of nodes, at most every 600 ms.
   */
  private fun checkShortVideo(pkg: String) {
    val nowMs = android.os.SystemClock.uptimeMillis()
    if (nowMs - lastShortCheck < 600L) return
    lastShortCheck = nowMs
    try {
      val cfg = readConfig() ?: return
      val mode = configString(cfg, KEY_SHORT_VIDEO_MODE)
      if (mode == null || mode == "off") return
      val now = Calendar.getInstance()
      val windowOpen = isStudyWindow(cfg, now) ||
        (isSleepWindow(cfg, now) && configBool(cfg, KEY_SLEEP_BLOCK_ENABLED, false))
      if (!ShortVideoPolicy.active(mode, windowOpen)) return
      if (isCallActive()) return
      val root = rootInActiveWindow ?: return
      try {
        if (root.packageName?.toString() != pkg) return
        if (!containsShortVideo(root, pkg)) return
      } finally {
        if (Build.VERSION.SDK_INT < 33) {
          @Suppress("DEPRECATION") root.recycle()
        }
      }
      if (nowMs - lastShortBack < 1500L) return
      lastShortBack = nowMs
      performGlobalAction(GLOBAL_ACTION_BACK)
    } catch (_: Exception) {
      // Never crash the service on a bad event.
    }
  }

  private fun containsShortVideo(root: AccessibilityNodeInfo, pkg: String): Boolean {
    val queue = ArrayDeque<AccessibilityNodeInfo>()
    queue.add(root)
    var visited = 0
    while (queue.isNotEmpty() && visited < 400) {
      val node = queue.removeFirst()
      visited++
      if (ShortVideoPolicy.isShortVideoView(pkg, node.viewIdResourceName)) return true
      for (i in 0 until node.childCount) {
        val child = node.getChild(i) ?: continue
        queue.add(child)
      }
    }
    return false
  }

  override fun onInterrupt() {
    removeOverlay()
  }

  override fun onDestroy() {
    handler.removeCallbacks(recheckRunnable)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (callModeListener as? AudioManager.OnModeChangedListener)?.let {
        try {
          (getSystemService(AUDIO_SERVICE) as AudioManager).removeOnModeChangedListener(it)
        } catch (_: Exception) {
        }
      }
    }
    try {
      prefs().unregisterOnSharedPreferenceChangeListener(configListener)
    } catch (_: Exception) {
      // Already unregistered.
    }
    removeOverlay()
    super.onDestroy()
  }

  private fun prefs(): SharedPreferences =
    getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  /**
   * ROOT CAUSE (fixed 2026-11-23): the JS bridge (AhdoraBlock inline
   * module) writes the WHOLE config as ONE JSON string under the
   * single key "config" (see setConfig/getConfig). This service used
   * to read each field as its own SharedPreferences key
   * (getBoolean("blocking_enabled"), getString("prayer_times"), …) —
   * keys the bridge never writes — so every read fell back to its
   * default: blocking_enabled=false, empty blocked list, no sleep
   * window. The service therefore NEVER blocked anything, no matter
   * which permissions the user granted. All config reads below go
   * through this one blob now; the keys above are only the field
   * names inside that JSON object.
   */
  private fun readConfig(): JSONObject? {
    val raw = prefs().getString("config", null) ?: return null
    if (raw.isEmpty()) return null
    return try {
      JSONObject(raw)
    } catch (_: Exception) {
      null
    }
  }

  private fun configBool(cfg: JSONObject, key: String, default: Boolean): Boolean =
    if (cfg.has(key)) cfg.optBoolean(key, default) else default

  private fun configString(cfg: JSONObject, key: String): String? {
    val v = cfg.optString(key, "")
    return if (v.isEmpty()) null else v
  }

  private fun configInt(cfg: JSONObject, key: String, default: Int): Int =
    cfg.optInt(key, default)

  private fun configStringList(cfg: JSONObject, key: String): List<String> {
    val arr = cfg.optJSONArray(key) ?: return emptyList()
    return List(arr.length()) { arr.optString(it) }.filter { it.isNotEmpty() }
  }

  private fun configPrayed(cfg: JSONObject): Map<String, String> {
    val obj = cfg.optJSONObject(KEY_PRAYED) ?: return emptyMap()
    val out = mutableMapOf<String, String>()
    val keys = obj.keys()
    while (keys.hasNext()) {
      val k = keys.next()
      out[k] = obj.optString(k)
    }
    return out
  }

  /** Decide whether [pkg] should be blocked right now; show/remove overlay. */
  private fun evaluate(pkg: String) {
    val cfg = readConfig() ?: run {
      removeOverlay()
      return
    }
    if (!configBool(cfg, KEY_BLOCKING_ENABLED, false)) {
      removeOverlay()
      return
    }
    if (isCallActive()) {
      removeOverlay()
      return
    }
    when (BlockPolicy.classify(pkg, keyboardPackage(), deviceDefaults())) {
      BlockPolicy.Action.IGNORE -> return
      BlockPolicy.Action.ALLOW -> {
        removeOverlay()
        return
      }
      BlockPolicy.Action.CHECK -> Unit
    }
    val now = Calendar.getInstance()
    // Prayer lock: blocks ALL apps.
    val prayer = currentPrayerLock(cfg, now)
    if (prayer != null) {
      showOverlay("prayer", prayer)
      return
    }
    // Study block: blocks only the user-picked packages, while a
    // Focus session is running.
    if (isStudyWindow(cfg, now)) {
      val blocked = configStringList(cfg, KEY_BLOCKED_PACKAGES).toSet()
      val youtubeAllowed = configBool(cfg, KEY_YOUTUBE_ALLOWED, false)
      if (blocked.contains(pkg) && !(youtubeAllowed && pkg == PKG_YOUTUBE)) {
        showOverlay("study", null)
        return
      }
    }
    // Sleep block: blocks only the user-picked packages.
    if (isSleepWindow(cfg, now) && configBool(cfg, KEY_SLEEP_BLOCK_ENABLED, false)) {
      val blocked = configStringList(cfg, KEY_BLOCKED_PACKAGES).toSet()
      val youtubeAllowed = configBool(cfg, KEY_YOUTUBE_ALLOWED, false)
      if (blocked.contains(pkg) && !(youtubeAllowed && pkg == PKG_YOUTUBE)) {
        showOverlay("sleep", null)
        return
      }
    }
    removeOverlay()
  }

  /**
   * Returns the prayer name whose lock window covers [now], or null.
   * A prayer locks from its time until time + grace minutes, unless the
   * user already confirmed that prayer today.
   *
   * Which day's times: the config carries today's list (with the
   * date it belongs to) plus tomorrow's list. Before this, only
   * one day's list existed, so after midnight the service kept
   * enforcing YESTERDAY's times until the app was opened and
   * re-synced — prayer blocking silently used the wrong day.
   */
  private fun currentPrayerLock(cfg: JSONObject, now: Calendar): String? {
    if (!configBool(cfg, KEY_PRAYER_BLOCK_ENABLED, false)) return null
    val today = dateKey(now)
    val syncDate = configString(cfg, KEY_PRAYER_DATE)
    val yesterday = Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, -1) }
    val times: List<String>
    val names: List<String>
    when (syncDate) {
      today -> {
        times = configStringList(cfg, KEY_PRAYER_TIMES)
        names = configStringList(cfg, KEY_PRAYER_NAMES)
      }
      dateKey(yesterday) -> {
        // Synced yesterday: today's times are the "tomorrow" list.
        times = configStringList(cfg, KEY_PRAYER_TIMES_TOMORROW)
        names = configStringList(cfg, KEY_PRAYER_NAMES_TOMORROW)
      }
      else -> return null // No dated list — never guess from a stale one.
    }
    if (times.isEmpty()) return null
    val grace = configInt(cfg, KEY_PRAYER_GRACE_MIN, DEFAULT_GRACE_MIN)
    val prayed = configPrayed(cfg)
    for (i in times.indices) {
      val name = names.getOrNull(i) ?: "Namaz"
      if (prayed[name] == today) continue
      val start = parseHHmm(times[i]) ?: continue
      val end = (start.clone() as Calendar).apply { add(Calendar.MINUTE, grace) }
      if (!now.before(start) && now.before(end)) return name
    }
    return null
  }

  /**
   * True while a Focus (Pomodoro) study session is running: the
   * setting is on, the JS side marked a session active, and its
   * wall-clock end is still in the future. The end check is the
   * self-heal — if the app was closed when the session ended (or
   * the JS side never cleared it), the block still lifts on its
   * own instead of blocking forever.
   */
  private fun isStudyWindow(cfg: JSONObject, now: Calendar): Boolean {
    if (!configBool(cfg, KEY_STUDY_BLOCK_ENABLED, false)) return false
    if (!configBool(cfg, KEY_STUDY_ACTIVE, false)) return false
    val endStr = configString(cfg, KEY_STUDY_END) ?: return false
    val endMs = try {
      SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
        timeZone = java.util.TimeZone.getTimeZone("UTC")
      }.parse(endStr)?.time
    } catch (_: Exception) {
      null
    } ?: return false
    return now.timeInMillis < endMs
  }

  /** True when [now] falls inside the sleep window (handles overnight). */
  private fun isSleepWindow(cfg: JSONObject, now: Calendar): Boolean {
    val startStr = configString(cfg, KEY_SLEEP_START) ?: return false
    val endStr = configString(cfg, KEY_SLEEP_END) ?: return false
    val start = parseHHmm(startStr) ?: return false
    val end = parseHHmm(endStr) ?: return false
    val nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
    val startMin = start.get(Calendar.HOUR_OF_DAY) * 60 + start.get(Calendar.MINUTE)
    val endMin = end.get(Calendar.HOUR_OF_DAY) * 60 + end.get(Calendar.MINUTE)
    return if (startMin <= endMin) {
      nowMin in startMin until endMin
    } else {
      nowMin >= startMin || nowMin < endMin
    }
  }

  /** Parse "HH:mm" into a Calendar set to today. */
  private fun parseHHmm(value: String): Calendar? {
    return try {
      val parts = value.split(":")
      if (parts.size != 2) return null
      val h = parts[0].toInt()
      val m = parts[1].toInt()
      if (h !in 0..23 || m !in 0..59) return null
      Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, h)
        set(Calendar.MINUTE, m)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
    } catch (_: Exception) {
      null
    }
  }

  private fun dateKey(cal: Calendar): String =
    SimpleDateFormat("yyyy-MM-dd", Locale.US).format(cal.time)

  private fun recordPrayed(prayerName: String) {
    // The "prayed" map lives INSIDE the "config" blob (the bridge's
    // confirmPrayer edits the same blob). Writing it as a separate
    // SharedPreferences key — as this used to do — meant the service
    // and the bridge each kept their own copy and neither saw the
    // other's unlock.
    val p = prefs()
    val cfg = readConfig() ?: JSONObject()
    val today = dateKey(Calendar.getInstance())
    val map = configPrayed(cfg).toMutableMap()
    map[prayerName] = today
    cfg.put(KEY_PRAYED, JSONObject(map as Map<*, *>))
    p.edit().putString("config", cfg.toString()).apply()
  }

  // ---- Overlay ----

  private fun showOverlay(mode: String, prayerName: String?) {
    if (overlayView != null && overlayMode == mode && overlayPrayerName == prayerName) return
    removeOverlay()
    val wm = windowManager ?: return
    val ctx: Context = this
    val root = LinearLayout(ctx).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(Color.parseColor("#06231F"))
      setPadding(48, 48, 48, 48)
    }
    val title = TextView(ctx).apply {
      text = when (mode) {
        "prayer" -> "Namaz ka time"
        "study" -> "Padhai ka time"
        else -> "Sone ka time"
      }
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 28f)
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
    }
    val body = TextView(ctx).apply {
      text = when (mode) {
        "prayer" -> "Saare apps band hain jab tak aap namaz na padh lein."
        "study" -> "Focus session chal rahi hai — ye apps ab band hain. Session khatam hote hi khul jayenge."
        else -> "Sone ka time hai. Ye apps ab band hain — subah uthne par khulenge."
      }
      setTextColor(Color.parseColor("#B8CFCB"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
      gravity = Gravity.CENTER
      setPadding(0, 24, 0, 32)
    }
    root.addView(title)
    root.addView(body)
    if (mode == "prayer") {
      val btn = Button(ctx).apply {
        text = "Haan, maine namaz padh li"
        setTextColor(Color.WHITE)
        setBackgroundColor(Color.parseColor("#0B4F4A"))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
        setPadding(32, 24, 32, 24)
        setOnClickListener {
          val name = overlayPrayerName ?: return@setOnClickListener
          recordPrayed(name)
          removeOverlay()
        }
      }
      root.addView(btn)
      val hint = TextView(ctx).apply {
        text = "Namaz padhne ke baad dabao — saare apps khul jayenge."
        setTextColor(Color.parseColor("#B8CFCB"))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
        gravity = Gravity.CENTER
        setPadding(0, 20, 0, 0)
      }
      root.addView(hint)
    } else {
      val hint = TextView(ctx).apply {
        text = if (mode == "study") {
          "AHDORA kholo aur session khatam karo — block hat jayega."
        } else {
          "Calls aur emergency hamesha khule rehte hain."
        }
        setTextColor(Color.parseColor("#B8CFCB"))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
        gravity = Gravity.CENTER
      }
      root.addView(hint)
    }
    // Always one tap away from the dialer, whatever is being blocked.
    val emergency = Button(ctx).apply {
      text = "Call / Emergency"
      setTextColor(Color.WHITE)
      setBackgroundColor(Color.parseColor("#7A2E2A"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      setPadding(32, 20, 32, 20)
      setOnClickListener {
        try {
          startActivity(
            Intent(Intent.ACTION_DIAL, Uri.parse("tel:"))
              .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          )
          removeOverlay()
        } catch (_: Exception) {
          // No dialer on this device.
        }
      }
    }
    root.addView(
      emergency,
      LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.WRAP_CONTENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
      ).apply { topMargin = 40 }
    )
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      else
        @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_SYSTEM_ALERT,
      // Sleep and study have no button, so the overlay never takes
      // input focus: without this, showing it steals focus from the
      // blocked app and the focus change fires another window event
      // — more churn for the flicker loop above. The overlay still
      // eats every touch (it is a full-screen view), so the app
      // behind stays unusable. Prayer keeps focus so its "prayed"
      // button can be tapped.
      if (mode != "prayer") {
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
          WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
      } else {
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
      },
      android.graphics.PixelFormat.TRANSLUCENT
    )
    try {
      wm.addView(root, params)
      overlayView = root
      overlayMode = mode
      overlayPrayerName = prayerName
      overlayShownAt = android.os.SystemClock.uptimeMillis()
    } catch (_: Exception) {
      // Overlay permission missing or WindowManager rejected it; skip.
      overlayView = null
      overlayMode = null
      overlayPrayerName = null
      overlayShownAt = 0L
    }
  }

  private fun removeOverlay() {
    val view = overlayView ?: return
    try {
      windowManager?.removeView(view)
    } catch (_: Exception) {
      // Already removed.
    }
    overlayView = null
    overlayMode = null
    overlayPrayerName = null
    overlayShownAt = 0L
  }
}
