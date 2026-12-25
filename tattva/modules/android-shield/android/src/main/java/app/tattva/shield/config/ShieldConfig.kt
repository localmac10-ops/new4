package app.tattva.shield.config

import app.tattva.shield.engine.ShieldRules
import org.json.JSONException
import org.json.JSONObject

/** Copy for the native block screen. Built in TS from ShieldCopy and pushed with `setOverlayContext`. */
data class OverlayContext(val title: String, val body: String, val primaryButton: String)

/**
 * Everything the `:shield` process needs from the app. Written only by the main
 * process (the Expo module), read by the `:shield` process.
 */
data class ShieldConfig(
  val rules: ShieldRules = ShieldRules(),
  val overlay: OverlayContext? = null,
) {
  fun toJson(): String {
    val json = JSONObject()
    json.put("v", SCHEMA_VERSION)
    json.put("blockingEnabled", rules.blockingEnabled)
    json.put("disclosureAccepted", rules.disclosureAccepted)
    json.put(
      "rules",
      JSONObject()
        .put("instagramReels", rules.instagramReels)
        .put("youtubeShorts", rules.youtubeShorts)
        .put("tiktok", rules.tiktok)
        .put("friendSentReelGrace", rules.friendSentReelGrace),
    )
    overlay?.let {
      json.put(
        "overlay",
        JSONObject().put("title", it.title).put("body", it.body).put("primaryButton", it.primaryButton),
      )
    }
    return json.toString()
  }

  companion object {
    private const val SCHEMA_VERSION = 1

    /** Missing or unreadable config means "blocking off, no consent": the safe default. */
    fun fromJson(text: String?): ShieldConfig {
      if (text.isNullOrBlank()) return ShieldConfig()
      return try {
        val json = JSONObject(text)
        val defaults = ShieldRules()
        val rules = json.optJSONObject("rules")
        val overlay = json.optJSONObject("overlay")
        ShieldConfig(
          rules = ShieldRules(
            blockingEnabled = json.optBoolean("blockingEnabled", false),
            disclosureAccepted = json.optBoolean("disclosureAccepted", false),
            instagramReels = rules?.optBoolean("instagramReels", defaults.instagramReels) ?: defaults.instagramReels,
            youtubeShorts = rules?.optBoolean("youtubeShorts", defaults.youtubeShorts) ?: defaults.youtubeShorts,
            tiktok = rules?.optBoolean("tiktok", defaults.tiktok) ?: defaults.tiktok,
            friendSentReelGrace = rules?.optBoolean("friendSentReelGrace", defaults.friendSentReelGrace)
              ?: defaults.friendSentReelGrace,
          ),
          overlay = overlay?.let {
            OverlayContext(
              title = it.optString("title"),
              body = it.optString("body"),
              primaryButton = it.optString("primaryButton"),
            )
          },
        )
      } catch (_: JSONException) {
        ShieldConfig()
      }
    }
  }
}
