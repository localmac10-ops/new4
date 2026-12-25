package app.tattva.shield.engine

/** The only three packages the Shield ever looks at. Mirrors `packageNames` in the service config XML. */
enum class TargetApp(
  val packageName: String,
  /**
   * True when the short-video feed is the first screen of the app. Blocking such
   * a feed on sight would lock the user out of the app's inbox and profile too,
   * so these apps always use "first video plays, first swipe blocks".
   */
  val feedIsLaunchSurface: Boolean,
) {
  INSTAGRAM("com.instagram.android", feedIsLaunchSurface = false),
  YOUTUBE("com.google.android.youtube", feedIsLaunchSurface = false),
  TIKTOK("com.zhiliaoapp.musically", feedIsLaunchSurface = true),
  ;

  companion object {
    fun fromPackage(packageName: String?): TargetApp? = entries.firstOrNull { it.packageName == packageName }
  }
}

/** How much to trust a selector entry. Nothing below is [VERIFIED_ON_DEVICE] yet. */
enum class Provenance {
  /** Checked with a layout dump of the stated version range on a real device. */
  VERIFIED_ON_DEVICE,

  /** Written from memory of public layout dumps and open-source blockers. Not checked against a current build. */
  RECALLED_UNVERIFIED,

  /** No usable resource IDs are known (obfuscated or Litho-rendered). Detection relies on structure only. */
  STRUCTURAL_ONLY,
}

/**
 * Resource-ID signatures for one app over one `versionCode` range (both ends inclusive).
 * IDs are entry names without the `pkg:id/` prefix.
 */
data class SelectorEntry(
  val packageName: String,
  val minVersionCode: Long,
  val maxVersionCode: Long,
  /** The vertical pager that hosts one full-screen video per page. */
  val feedPagerIds: Set<String>,
  /** Buttons of the right-rail action stack (like, comment, share ...). */
  val actionRailIds: Set<String>,
  /** How many distinct [actionRailIds] must sit on the right side for the rail to count. */
  val minActionRailMatches: Int = 2,
  /** Direct-message compose box. Its presence means "do not block". */
  val dmComposeIds: Set<String>,
  /** The regular (landscape-shaped) video player. Its presence means "do not block". */
  val landscapePlayerIds: Set<String>,
  val provenance: Provenance,
) {
  init {
    require(minVersionCode <= maxVersionCode) { "Empty versionCode range for $packageName" }
    require(minActionRailMatches >= 1) { "minActionRailMatches must be at least 1" }
  }

  fun covers(versionCode: Long): Boolean = versionCode in minVersionCode..maxVersionCode
}

class SelectorTable(entries: List<SelectorEntry>) {
  private val byPackage: Map<String, List<SelectorEntry>> =
    entries.groupBy { it.packageName }.mapValues { (_, list) -> list.sortedBy { it.minVersionCode } }

  init {
    for ((packageName, list) in byPackage) {
      for (i in 1 until list.size) {
        require(list[i - 1].maxVersionCode < list[i].minVersionCode) {
          "Overlapping versionCode ranges for $packageName"
        }
      }
    }
  }

  /** The entry whose range holds [versionCode], or null (structural detection only). */
  fun select(packageName: String, versionCode: Long): SelectorEntry? =
    byPackage[packageName]?.firstOrNull { it.covers(versionCode) }
}

/**
 * The shipped selector table.
 *
 * READ THIS BEFORE TRUSTING AN ID: none of these entries has been checked on a
 * device from this codebase. Each one states where it came from. An entry that
 * turns out to be wrong does not break detection by itself, because every
 * signal falls back to the structural heuristic in [FeedDetector] when its IDs
 * are not found in the tree; it only removes the more precise ID match.
 *
 * To add a verified entry: dump the layout (`uiautomator dump` or Layout
 * Inspector) on the Reels/Shorts player, the DM thread and the normal video
 * player for a known `versionCode`, split the open-ended range at that
 * version, and mark the new entry [Provenance.VERIFIED_ON_DEVICE].
 */
object DefaultSelectorTable {
  /** Open-ended on both sides until real version boundaries are measured. */
  private const val ANY_MIN = 0L
  private const val ANY_MAX = Long.MAX_VALUE

  val instagram = SelectorEntry(
    packageName = TargetApp.INSTAGRAM.packageName,
    minVersionCode = ANY_MIN,
    maxVersionCode = ANY_MAX,
    // RECALLED_UNVERIFIED: `clips_viewer_view_pager` is the ID most often cited for the
    // Reels viewer pager in public layout dumps; `clips_swipe_refresh_container` is its
    // usual parent on the Reels tab. Neither was dumped from a current build here.
    feedPagerIds = setOf("clips_viewer_view_pager", "clips_swipe_refresh_container"),
    // RECALLED_UNVERIFIED: button IDs recalled for the Reels right rail. The same names
    // may exist on other Instagram surfaces, which is why the detector also requires
    // them to sit on the right side of the screen.
    actionRailIds = setOf("like_button", "comment_button", "direct_share_button"),
    minActionRailMatches = 2,
    // RECALLED_UNVERIFIED: the Direct thread composer text field and its container.
    dmComposeIds = setOf("row_thread_composer_edittext", "row_thread_composer_container"),
    // No ID known for a landscape player in Instagram; the structural rules cover it.
    landscapePlayerIds = emptySet(),
    provenance = Provenance.RECALLED_UNVERIFIED,
  )

  val youtube = SelectorEntry(
    packageName = TargetApp.YOUTUBE.packageName,
    minVersionCode = ANY_MIN,
    maxVersionCode = ANY_MAX,
    // RECALLED_UNVERIFIED: container IDs recalled for the Shorts player. Much of the
    // Shorts UI is drawn by Litho and exposes no resource IDs at all.
    feedPagerIds = setOf("reel_recycler", "reel_player_page_container"),
    // No reliable IDs: the Shorts like/comment/share column is Litho-rendered in the
    // builds this was recalled from. The rail is found structurally.
    actionRailIds = emptySet(),
    // No ID known for a compose box that matters here; any visible editable field
    // already counts as an exclusion structurally.
    dmComposeIds = emptySet(),
    // RECALLED_UNVERIFIED: the regular watch-page player.
    landscapePlayerIds = setOf("watch_player", "player_fragment_container"),
    provenance = Provenance.RECALLED_UNVERIFIED,
  )

  val tiktok = SelectorEntry(
    packageName = TargetApp.TIKTOK.packageName,
    minVersionCode = ANY_MIN,
    maxVersionCode = ANY_MAX,
    // STRUCTURAL_ONLY: TikTok ships obfuscated resource names that change between
    // builds, so no ID is listed on purpose.
    feedPagerIds = emptySet(),
    actionRailIds = emptySet(),
    dmComposeIds = emptySet(),
    landscapePlayerIds = emptySet(),
    provenance = Provenance.STRUCTURAL_ONLY,
  )

  val table = SelectorTable(listOf(instagram, youtube, tiktok))
}
