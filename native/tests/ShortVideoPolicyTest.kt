// JVM test for ShortVideoPolicy (no Android needed).
import com.ahdora.app.block.ShortVideoPolicy as P

fun main() {
  var failed = 0
  fun check(name: String, got: Boolean, want: Boolean) {
    println("${if (got == want) "ok  " else "FAIL"} $name")
    if (got != want) failed++
  }
  check("yt shorts player", P.isShortVideoView(P.YOUTUBE, "com.google.android.youtube:id/reel_player_page_container"), true)
  check("yt shorts recycler", P.isShortVideoView(P.YOUTUBE, "com.google.android.youtube:id/reel_recycler"), true)
  check("yt home feed is not shorts", P.isShortVideoView(P.YOUTUBE, "com.google.android.youtube:id/results"), false)
  check("yt shelf on home is not shorts", P.isShortVideoView(P.YOUTUBE, "com.google.android.youtube:id/reel_shelf"), false)
  check("ig reels viewer", P.isShortVideoView(P.INSTAGRAM, "com.instagram.android:id/clips_viewer_view_pager"), true)
  check("ig reels tab button is not reels", P.isShortVideoView(P.INSTAGRAM, "com.instagram.android:id/clips_tab"), false)
  check("ig feed", P.isShortVideoView(P.INSTAGRAM, "com.instagram.android:id/feed_tab"), false)
  check("other app", P.isShortVideoView("com.whatsapp", "com.whatsapp:id/clips_viewer_x"), false)
  check("null id", P.isShortVideoView(P.YOUTUBE, null), false)
  check("off", P.active("off", true), false)
  check("null mode", P.active(null, true), false)
  check("focus outside window", P.active("focus", false), false)
  check("focus inside window", P.active("focus", true), true)
  check("always", P.active("always", false), true)
  if (failed > 0) { println("$failed FAILED"); kotlin.system.exitProcess(1) }
  println("all passed")
}
