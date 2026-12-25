// Runs on a plain JVM with the android-all jar on the classpath (its org.json is the real
// implementation). Checks the two JSON codecs that carry data between processes.
package app.tattva.shield.smoke

import app.tattva.shield.ShieldProcess
import app.tattva.shield.config.OverlayContext
import app.tattva.shield.config.ShieldConfig
import app.tattva.shield.engine.ShieldRules
import app.tattva.shield.widget.WidgetState

private var checks = 0

private fun check(condition: Boolean, what: String) {
  if (!condition) throw AssertionError("FAILED: $what")
  checks++
}

fun main() {
  val config = ShieldConfig(
    rules = ShieldRules(
      blockingEnabled = true,
      disclosureAccepted = true,
      instagramReels = true,
      youtubeShorts = false,
      tiktok = true,
      friendSentReelGrace = false,
    ),
    overlay = OverlayContext("Title \"quoted\"", "Body with\nnewline and त्त्व", "Swap"),
  )
  check(ShieldConfig.fromJson(config.toJson()) == config, "ShieldConfig round trip")
  check(ShieldConfig.fromJson(ShieldConfig().toJson()) == ShieldConfig(), "default ShieldConfig round trip")
  check(ShieldConfig.fromJson(null) == ShieldConfig(), "missing config is the safe default")
  check(ShieldConfig.fromJson("{not json") == ShieldConfig(), "corrupt config is the safe default")
  check(!ShieldConfig.fromJson("{}").rules.blockingEnabled, "empty config: blocking off")
  check(!ShieldConfig.fromJson("{}").rules.disclosureAccepted, "empty config: no consent")
  check(ShieldConfig.fromJson("""{"blockingEnabled":true}""").rules.instagramReels, "per-app rules default to on")

  val widget = WidgetState("Taत्त्व", "12h saved", "40m today", "habit-1", "Read 10 pages", "Log")
  check(WidgetState.fromJson(widget.toJson()) == widget, "WidgetState round trip")
  val noHabit = widget.copy(quickLogHabitId = null, quickLogHabitTitle = null)
  check(WidgetState.fromJson(noHabit.toJson()) == noHabit, "WidgetState round trip with null habit")
  check(WidgetState.fromJson(null) == null, "missing widget state")
  check(WidgetState.fromJson("[") == null, "corrupt widget state")

  check(ShieldProcess.isAuxiliaryProcessName("com.example.app:shield"), ":shield is auxiliary")
  check(ShieldProcess.isAuxiliaryProcessName("com.example.app:widget"), ":widget is auxiliary")
  check(!ShieldProcess.isAuxiliaryProcessName("com.example.app"), "main process is not auxiliary")
  check(!ShieldProcess.isAuxiliaryProcessName(null), "unknown process is not auxiliary")

  println("SMOKE OK ($checks checks)")
}
