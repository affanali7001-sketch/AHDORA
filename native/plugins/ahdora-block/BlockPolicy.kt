package com.ahdora.app.block

/**
 * Which foreground packages the blocker may act on. Pure Kotlin (no Android
 * imports) so it can be unit tested on the JVM.
 */
object BlockPolicy {
  enum class Action {
    /** Not a change of app (keyboard, System UI): leave the overlay as it is. */
    IGNORE,
    /** Never blocked: take any overlay down. */
    ALLOW,
    /** An ordinary app: the prayer / study / sleep rules decide. */
    CHECK
  }

  /**
   * Windows that open on top of another app. Treating these as a switch to
   * an allowed app is what let the keyboard (and the volume panel) lift the
   * overlay while the blocked app was still in front.
   */
  val TRANSIENT: Set<String> = setOf("com.android.systemui")

  val ESSENTIAL: Set<String> = setOf(
    "com.ahdora.app",
    "android",
    "com.android.settings",
    // Calls and in-call screens
    "com.android.dialer",
    "com.google.android.dialer",
    "com.samsung.android.dialer",
    "com.google.android.apps.dialer",
    "com.android.phone",
    "com.android.server.telecom",
    "com.android.incallui",
    "com.samsung.android.incallui",
    "com.oplus.dialer",
    "com.android.stk",
    // Emergency
    "com.android.emergency",
    "com.google.android.apps.safetyhub",
    "com.android.cellbroadcastreceiver",
    "com.google.android.cellbroadcastreceiver",
    // SMS
    "com.google.android.apps.messaging",
    "com.android.mms",
    "com.android.messaging",
    "com.samsung.android.messaging",
    "com.oneplus.mms",
    // Maps
    "com.google.android.apps.maps",
    "com.google.android.apps.mapslite",
    // Alarms must be dismissable
    "com.android.deskclock",
    "com.google.android.deskclock",
    "com.oneplus.deskclock",
    "com.coloros.alarmclock",
    "com.oplus.alarmclock",
    "com.sec.android.app.clockpackage",
    // Permission prompts and install / uninstall screens
    "com.android.permissioncontroller",
    "com.google.android.permissioncontroller",
    "com.android.packageinstaller",
    "com.google.android.packageinstaller",
    "com.android.intentresolver"
  )

  /**
   * @param keyboard package of the keyboard currently selected, or null
   * @param deviceDefaults this phone's default dialer, SMS app and launcher
   */
  fun classify(pkg: String, keyboard: String?, deviceDefaults: Set<String>): Action = when {
    pkg in TRANSIENT -> Action.IGNORE
    pkg in ESSENTIAL || pkg in deviceDefaults -> Action.ALLOW
    pkg == keyboard -> Action.IGNORE
    else -> Action.CHECK
  }
}
