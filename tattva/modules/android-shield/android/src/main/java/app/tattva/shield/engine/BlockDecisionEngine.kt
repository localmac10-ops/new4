package app.tattva.shield.engine

import kotlin.math.abs

/** What the user asked the Shield to do. Mirrors `AndroidFeedRules` plus the master switches. */
data class ShieldRules(
  /** `setBlockingEnabled`. */
  val blockingEnabled: Boolean = false,
  /** Prominent Disclosure consent. Without it the engine never inspects or blocks anything. */
  val disclosureAccepted: Boolean = false,
  val instagramReels: Boolean = true,
  val youtubeShorts: Boolean = true,
  val tiktok: Boolean = true,
  /** A friend-sent Reel plays once; the first swipe to the next one blocks. */
  val friendSentReelGrace: Boolean = true,
) {
  fun isEnabledFor(app: TargetApp): Boolean {
    if (!blockingEnabled || !disclosureAccepted) return false
    return when (app) {
      TargetApp.INSTAGRAM -> instagramReels
      TargetApp.YOUTUBE -> youtubeShorts
      TargetApp.TIKTOK -> tiktok
    }
  }

  val anyAppEnabled: Boolean get() = TargetApp.entries.any { isEnabledFor(it) }
}

enum class EventKind { WINDOW_STATE_CHANGED, WINDOW_CONTENT_CHANGED, VIEW_SCROLLED, RETRY_CHECK }

/** What a `TYPE_VIEW_SCROLLED` event says about itself. Null means the platform did not report it. */
data class ScrollInfo(
  val sourceViewId: String?,
  val sourceBounds: Bounds?,
  val deltaX: Int?,
  val deltaY: Int?,
)

enum class BlockAction {
  /** `GLOBAL_ACTION_BACK`: leave the feed, stay in the app. */
  BACK,

  /** `GLOBAL_ACTION_HOME`: used when a previous BACK did not get the user out of the feed. */
  HOME,
}

sealed class Decision {
  object None : Decision()
  data class Block(val action: BlockAction) : Decision()
}

data class EngineTuning(
  /** After a block, ignore everything for this long so queued retry checks cannot fire a second BACK. */
  val blockCooldownMs: Long = 1_200,
  /** A feed that vanishes for less than this is the same visit (transitions, sheets, tree in flux). */
  val exitDebounceMs: Long = 1_500,
  /** Scroll events this soon after the feed first appears are layout, not the user. */
  val scrollSettleMs: Long = 400,
  /** A registered swipe must be confirmed by a positive feed detection within this window. */
  val swipeValidityMs: Long = 1_500,
  /** A scroll with no usable source counts only if a feed detection follows this quickly. */
  val weakScrollValidityMs: Long = 300,
  /** Net vertical travel, as a fraction of the pager height, that means the page changed. */
  val swipeDistanceOfPager: Double = 0.5,
  /** How much of the pager a scroll source must cover to be taken for the pager. */
  val scrollSourceMinHeightOfPager: Double = 0.9,
  val scrollSourceMinWidthOfPager: Double = 0.9,
  val scrollSourceMaxTopOffsetOfPager: Double = 0.05,
  /**
   * BACK is escalated to HOME only when the feed is detected again this soon after a block
   * with no non-feed screen of the app in between. Later than this, the user most likely
   * left through another app (a link opened from a chat) and came back: start with BACK again.
   */
  val escalationWindowMs: Long = 20_000,
)

/**
 * Turns feed detections and scroll events into block decisions.
 *
 * - Grace off: block as soon as the feed is detected.
 * - Grace on (or an app whose feed is its launch screen): the first video
 *   plays; the first swipe of the pager to the next one blocks.
 *
 * Not thread-safe: the accessibility service calls it from one thread.
 */
class BlockDecisionEngine(
  rules: ShieldRules = ShieldRules(),
  private val tuning: EngineTuning = EngineTuning(),
) {
  private class Visit {
    var active = false
    var startedAtMs = 0L
    var nonFeedSinceMs: Long? = null
    var pagerBounds: Bounds? = null
    var pagerViewId: String? = null
    var netScrollY = 0L
    var swipeAtMs: Long? = null
    var weakScrollAtMs: Long? = null

    /** When a block was issued, if no non-feed screen of this app has been seen since. */
    var awaitingExitSinceMs: Long? = null

    fun end() {
      active = false
      nonFeedSinceMs = null
      pagerBounds = null
      pagerViewId = null
      netScrollY = 0
      swipeAtMs = null
      weakScrollAtMs = null
    }
  }

  var rules: ShieldRules = rules
    private set

  private val visits = HashMap<TargetApp, Visit>()
  private var lastBlockAtMs: Long? = null

  fun updateRules(newRules: ShieldRules) {
    rules = newRules
    for ((app, visit) in visits) {
      if (!newRules.isEnabledFor(app)) {
        visit.end()
        visit.awaitingExitSinceMs = null
      }
    }
  }

  /** Cheap gate for the service: false means do not even read the window content. */
  fun isWatching(packageName: String?): Boolean {
    val app = TargetApp.fromPackage(packageName) ?: return false
    return rules.isEnabledFor(app)
  }

  private fun requiresSwipe(app: TargetApp): Boolean = rules.friendSentReelGrace || app.feedIsLaunchSurface

  /**
   * Feeds one `TYPE_VIEW_SCROLLED` event. Needs no tree snapshot, so the service can
   * call it for every scroll event.
   *
   * @return true when this event completed a swipe, i.e. the caller should run a detection now.
   */
  fun onScroll(packageName: String, nowMs: Long, scroll: ScrollInfo): Boolean {
    val app = TargetApp.fromPackage(packageName) ?: return false
    if (!rules.isEnabledFor(app) || !requiresSwipe(app)) return false
    if (inCooldown(nowMs)) return false
    val visit = visits[app] ?: return false
    if (!visit.active) return false
    visit.nonFeedSinceMs?.let { if (nowMs - it >= tuning.exitDebounceMs) return false }
    if (nowMs - visit.startedAtMs < tuning.scrollSettleMs) return false
    if (visit.swipeAtMs != null) return false

    val dx = scroll.deltaX
    val dy = scroll.deltaY
    if (dx != null && dy != null) {
      if (dx == 0 && dy == 0) return false
      if (abs(dx) > abs(dy)) return false
    }

    if (scroll.sourceViewId == null && scroll.sourceBounds == null) {
      // Nothing to match against the pager: only count it if a feed detection follows at once.
      visit.weakScrollAtMs = nowMs
      return true
    }
    if (!isPagerSource(visit, scroll)) return false

    if (dy == null) {
      visit.swipeAtMs = nowMs
      return true
    }
    visit.netScrollY += dy
    val pagerHeight = visit.pagerBounds?.height ?: return false
    if (pagerHeight > 0 && abs(visit.netScrollY) >= pagerHeight * tuning.swipeDistanceOfPager) {
      visit.swipeAtMs = nowMs
      return true
    }
    return false
  }

  private fun isPagerSource(visit: Visit, scroll: ScrollInfo): Boolean {
    val pagerId = visit.pagerViewId
    if (pagerId != null && scroll.sourceViewId != null) return scroll.sourceViewId == pagerId
    val pager = visit.pagerBounds ?: return false
    val source = scroll.sourceBounds ?: return false
    return source.height >= pager.height * tuning.scrollSourceMinHeightOfPager &&
      source.width >= pager.width * tuning.scrollSourceMinWidthOfPager &&
      abs(source.top - pager.top) <= pager.height * tuning.scrollSourceMaxTopOffsetOfPager
  }

  /** Feeds one feed detection (from an event or from a +100/+250/+500 ms retry check). */
  fun onDetection(packageName: String, nowMs: Long, detection: Detection): Decision {
    val app = TargetApp.fromPackage(packageName) ?: return Decision.None
    val visit = visits.getOrPut(app) { Visit() }
    if (!rules.isEnabledFor(app)) {
      visit.end()
      visit.awaitingExitSinceMs = null
      return Decision.None
    }

    if (!detection.hasFeedSignature) {
      // A non-feed screen of this app: the previous block (if any) did get the user out.
      visit.awaitingExitSinceMs = null
      if (visit.active && visit.nonFeedSinceMs == null) visit.nonFeedSinceMs = nowMs
      return Decision.None
    }
    if (inCooldown(nowMs)) return Decision.None

    if (!detection.isFeed) {
      // Feed underneath a compose box or next to a landscape player: same visit, no block.
      visit.nonFeedSinceMs = null
      return Decision.None
    }

    val leftLongAgo = visit.nonFeedSinceMs?.let { nowMs - it >= tuning.exitDebounceMs } ?: false
    if (!visit.active || leftLongAgo) {
      visit.end()
      visit.active = true
      visit.startedAtMs = nowMs
    }
    visit.nonFeedSinceMs = null
    visit.pagerBounds = detection.pagerBounds
    visit.pagerViewId = detection.pagerViewId

    if (!requiresSwipe(app)) return block(visit, nowMs)

    val weak = visit.weakScrollAtMs
    if (weak != null) {
      visit.weakScrollAtMs = null
      if (visit.swipeAtMs == null && nowMs - weak <= tuning.weakScrollValidityMs) visit.swipeAtMs = weak
    }
    val swipe = visit.swipeAtMs ?: return Decision.None
    if (nowMs - swipe > tuning.swipeValidityMs) {
      // Stale: the swipe was never confirmed by a feed detection. Start counting again.
      visit.swipeAtMs = null
      visit.netScrollY = 0
      return Decision.None
    }
    return block(visit, nowMs)
  }

  private fun inCooldown(nowMs: Long): Boolean {
    val last = lastBlockAtMs ?: return false
    val elapsed = nowMs - last
    return elapsed in 0 until tuning.blockCooldownMs
  }

  private fun block(visit: Visit, nowMs: Long): Decision {
    val backDidNotLeave = visit.awaitingExitSinceMs?.let { nowMs - it in 0..tuning.escalationWindowMs } ?: false
    val action = if (backDidNotLeave) BlockAction.HOME else BlockAction.BACK
    visit.end()
    visit.awaitingExitSinceMs = nowMs
    lastBlockAtMs = nowMs
    return Decision.Block(action)
  }
}
