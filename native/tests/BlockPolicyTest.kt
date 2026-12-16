// JVM test for BlockPolicy (no Android needed):
//   kotlinc plugins/ahdora-block/BlockPolicy.kt tests/BlockPolicyTest.kt -include-runtime -d /tmp/t.jar && java -jar /tmp/t.jar
import com.ahdora.app.block.BlockPolicy
import com.ahdora.app.block.BlockPolicy.Action.*

fun main() {
  val kb = "com.google.android.inputmethod.latin"
  val defaults = setOf("com.truecaller", "com.example.sms", "com.android.launcher")
  val cases = listOf(
    "com.instagram.android" to CHECK, "com.whatsapp" to CHECK,
    "com.google.android.youtube" to CHECK, "com.android.chrome" to CHECK,
    kb to IGNORE, "com.android.systemui" to IGNORE,
    "com.google.android.dialer" to ALLOW, "com.android.incallui" to ALLOW,
    "com.android.phone" to ALLOW, "com.android.emergency" to ALLOW,
    "com.google.android.apps.messaging" to ALLOW, "com.oneplus.mms" to ALLOW,
    "com.google.android.apps.maps" to ALLOW, "com.oneplus.deskclock" to ALLOW,
    "com.android.settings" to ALLOW, "com.google.android.permissioncontroller" to ALLOW,
    "com.ahdora.app" to ALLOW,
    "com.truecaller" to ALLOW, "com.example.sms" to ALLOW, "com.android.launcher" to ALLOW
  )
  var failed = 0
  for ((pkg, want) in cases) {
    val got = BlockPolicy.classify(pkg, kb, defaults)
    println("${if (got == want) "ok  " else "FAIL"} $pkg -> $got")
    if (got != want) failed++
  }
  // An essential app stays allowed even if it is also the selected keyboard.
  if (BlockPolicy.classify("com.android.settings", "com.android.settings", defaults) != ALLOW) failed++
  // Unknown keyboard: nothing is ignored by accident.
  if (BlockPolicy.classify(kb, null, defaults) != CHECK) failed++
  println("${cases.size + 2} checks, $failed failed")
  if (failed > 0) kotlin.system.exitProcess(1)
}
