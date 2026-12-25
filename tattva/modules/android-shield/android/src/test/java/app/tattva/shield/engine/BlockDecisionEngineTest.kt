package app.tattva.shield.engine

import app.tattva.shield.engine.Screens.FULL
import app.tattva.shield.engine.Screens.INSTAGRAM
import app.tattva.shield.engine.Screens.NOT_FEED
import app.tattva.shield.engine.Screens.TIKTOK
import app.tattva.shield.engine.Screens.YOUTUBE
import app.tattva.shield.engine.Screens.feedDetection
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BlockDecisionEngineTest {
  private val enabled = ShieldRules(blockingEnabled = true, disclosureAccepted = true, friendSentReelGrace = false)
  private val graced = enabled.copy(friendSentReelGrace = true)

  private val back = Decision.Block(BlockAction.BACK)
  private val home = Decision.Block(BlockAction.HOME)
  private val none = Decision.None

  private val feed = feedDetection()

  /** A vertical swipe of the Reels pager itself, with deltas the platform did not report. */
  private val pagerScroll = ScrollInfo(sourceViewId = "clips_viewer_view_pager", sourceBounds = FULL, deltaX = null, deltaY = null)

  private fun pagerScroll(dy: Int, dx: Int = 0) = pagerScroll.copy(deltaX = dx, deltaY = dy)

  // ---- grace off: block as soon as the feed is detected ---------------------------------------

  @Test
  fun graceOffBlocksOnDetection() {
    val engine = BlockDecisionEngine(enabled)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, NOT_FEED))
    assertEquals(back, engine.onDetection(INSTAGRAM, 100, feed))
  }

  @Test
  fun graceOffBlocksFromARetryCheckWhenTheFirstTreeWasIncomplete() {
    val engine = BlockDecisionEngine(enabled)
    assertEquals(none, engine.onDetection(YOUTUBE, 0, NOT_FEED))
    assertEquals(none, engine.onDetection(YOUTUBE, 100, NOT_FEED))
    assertEquals(back, engine.onDetection(YOUTUBE, 250, feed))
  }

  @Test
  fun exclusionsNeverBlock() {
    val engine = BlockDecisionEngine(enabled)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feedDetection(exclusion = Exclusion.DM_COMPOSE)))
    assertEquals(none, engine.onDetection(YOUTUBE, 0, feedDetection(exclusion = Exclusion.LANDSCAPE_PLAYER)))
  }

  @Test
  fun cooldownSwallowsDetectionsRightAfterABlock() {
    val engine = BlockDecisionEngine(enabled)
    assertEquals(back, engine.onDetection(INSTAGRAM, 1_000, feed))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_100, feed))
    assertEquals(none, engine.onDetection(INSTAGRAM, 2_199, feed))
  }

  @Test
  fun escalatesToHomeWhenBackDidNotLeaveTheFeed() {
    val engine = BlockDecisionEngine(enabled)
    assertEquals(back, engine.onDetection(INSTAGRAM, 1_000, feed))
    assertEquals(home, engine.onDetection(INSTAGRAM, 2_300, feed))
  }

  @Test
  fun usesBackAgainOnceANonFeedScreenWasSeen() {
    val engine = BlockDecisionEngine(enabled)
    assertEquals(back, engine.onDetection(INSTAGRAM, 1_000, feed))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_300, NOT_FEED))
    assertEquals(back, engine.onDetection(INSTAGRAM, 5_000, feed))
  }

  @Test
  fun escalationExpiresWhenTheUserLeftThroughAnotherApp() {
    // A Shorts link opened from a chat: BACK returns to the chat, so no non-feed YouTube
    // screen is ever seen. Opening another link a minute later must not jump to HOME.
    val engine = BlockDecisionEngine(enabled)
    assertEquals(back, engine.onDetection(YOUTUBE, 1_000, feed))
    assertEquals(back, engine.onDetection(YOUTUBE, 61_000, feed))
    // ...and if that BACK does not leave the feed, the escalation still works.
    assertEquals(home, engine.onDetection(YOUTUBE, 63_000, feed))
  }

  @Test
  fun escalationWindowIsInclusiveAndTunable() {
    val engine = BlockDecisionEngine(enabled, EngineTuning(escalationWindowMs = 5_000))
    assertEquals(back, engine.onDetection(INSTAGRAM, 1_000, feed))
    assertEquals(home, engine.onDetection(INSTAGRAM, 6_000, feed))
    assertEquals(back, engine.onDetection(INSTAGRAM, 11_001, feed))
  }

  // ---- disabled-per-app rules ----------------------------------------------------------------

  @Test
  fun disabledAppIsNeverBlockedWhileOthersStillAre() {
    val engine = BlockDecisionEngine(enabled.copy(instagramReels = false))
    assertFalse(engine.isWatching(INSTAGRAM))
    assertTrue(engine.isWatching(YOUTUBE))
    assertTrue(engine.isWatching(TIKTOK))
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertEquals(back, engine.onDetection(YOUTUBE, 0, feedDetection(pagerId = "reel_recycler")))
  }

  @Test
  fun eachAppRuleIsIndependent() {
    assertFalse(BlockDecisionEngine(enabled.copy(youtubeShorts = false)).isWatching(YOUTUBE))
    assertFalse(BlockDecisionEngine(enabled.copy(tiktok = false)).isWatching(TIKTOK))
    val onlyTiktok = enabled.copy(instagramReels = false, youtubeShorts = false)
    assertEquals(listOf(TargetApp.TIKTOK), TargetApp.entries.filter { onlyTiktok.isEnabledFor(it) })
    assertTrue(onlyTiktok.anyAppEnabled)
    assertFalse(enabled.copy(instagramReels = false, youtubeShorts = false, tiktok = false).anyAppEnabled)
  }

  @Test
  fun masterSwitchOffWatchesNothing() {
    val engine = BlockDecisionEngine(enabled.copy(blockingEnabled = false))
    for (app in TargetApp.entries) assertFalse(engine.isWatching(app.packageName))
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
  }

  @Test
  fun withoutDisclosureConsentNothingIsWatched() {
    val engine = BlockDecisionEngine(enabled.copy(disclosureAccepted = false))
    for (app in TargetApp.entries) assertFalse(engine.isWatching(app.packageName))
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
  }

  @Test
  fun packagesOutsideTheThreeTargetsAreIgnored() {
    val engine = BlockDecisionEngine(enabled)
    assertFalse(engine.isWatching("com.whatsapp"))
    assertFalse(engine.isWatching(null))
    assertEquals(none, engine.onDetection("com.whatsapp", 0, feed))
    assertFalse(engine.onScroll("com.whatsapp", 0, pagerScroll))
  }

  @Test
  fun turningARuleOffMidVisitStopsBlocking() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    engine.updateRules(graced.copy(instagramReels = false))
    assertFalse(engine.onScroll(INSTAGRAM, 1_000, pagerScroll))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_010, feed))
    engine.updateRules(graced)
    // Re-enabled: a fresh visit, so the first Reel plays again.
    assertEquals(none, engine.onDetection(INSTAGRAM, 2_000, feed))
  }

  // ---- friend-sent Reel grace: first Reel plays, first swipe blocks ---------------------------

  @Test
  fun graceLetsTheFirstReelPlay() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertEquals(none, engine.onDetection(INSTAGRAM, 100, feed))
    assertEquals(none, engine.onDetection(INSTAGRAM, 60_000, feed))
  }

  @Test
  fun graceBlocksOnTheFirstSwipe() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertTrue(engine.onScroll(INSTAGRAM, 5_000, pagerScroll))
    assertEquals(back, engine.onDetection(INSTAGRAM, 5_000, feed))
  }

  @Test
  fun friendSentReelFlowEndToEnd() {
    val engine = BlockDecisionEngine(graced)
    // In the DM thread: scrolling messages is nobody's business.
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, NOT_FEED))
    assertFalse(engine.onScroll(INSTAGRAM, 500, ScrollInfo("message_list", Bounds(0, 200, 1080, 2150), 0, 300)))
    // Tap the Reel a friend sent: it plays.
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_000, NOT_FEED))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_250, feed))
    assertEquals(none, engine.onDetection(INSTAGRAM, 20_000, feed))
    // Swipe to the next one: blocked, back to the thread.
    assertTrue(engine.onScroll(INSTAGRAM, 20_500, pagerScroll))
    assertEquals(back, engine.onDetection(INSTAGRAM, 20_500, feed))
    assertEquals(none, engine.onDetection(INSTAGRAM, 22_000, NOT_FEED))
    // Another friend-sent Reel later gets its own grace.
    assertEquals(none, engine.onDetection(INSTAGRAM, 30_000, feed))
    assertTrue(engine.onScroll(INSTAGRAM, 40_000, pagerScroll))
    assertEquals(back, engine.onDetection(INSTAGRAM, 40_000, feed))
  }

  @Test
  fun scrollEventsWhileTheFeedSettlesAreNotASwipe() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_000, feed))
    assertFalse(engine.onScroll(INSTAGRAM, 1_050, pagerScroll))
    assertFalse(engine.onScroll(INSTAGRAM, 1_399, pagerScroll))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_399, feed))
    assertTrue(engine.onScroll(INSTAGRAM, 1_400, pagerScroll))
  }

  @Test
  fun scrollBeforeAnyFeedWasSeenIsIgnored() {
    val engine = BlockDecisionEngine(graced)
    assertFalse(engine.onScroll(INSTAGRAM, 5_000, pagerScroll))
    assertEquals(none, engine.onDetection(INSTAGRAM, 5_000, feed))
  }

  @Test
  fun swipeNeedsHalfAPageOfNetTravelWhenDeltasAreReported() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    // Drag a little and let it snap back: net travel returns to zero.
    assertFalse(engine.onScroll(INSTAGRAM, 1_000, pagerScroll(dy = 400)))
    assertFalse(engine.onScroll(INSTAGRAM, 1_016, pagerScroll(dy = 400)))
    assertFalse(engine.onScroll(INSTAGRAM, 1_032, pagerScroll(dy = -800)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_100, feed))
    // A real page change: 2400 px page, threshold 1200 px.
    assertFalse(engine.onScroll(INSTAGRAM, 2_000, pagerScroll(dy = 600)))
    assertFalse(engine.onScroll(INSTAGRAM, 2_016, pagerScroll(dy = 500)))
    assertTrue(engine.onScroll(INSTAGRAM, 2_032, pagerScroll(dy = 100)))
    assertEquals(back, engine.onDetection(INSTAGRAM, 2_032, feed))
  }

  @Test
  fun swipingBackUpAlsoCounts() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertTrue(engine.onScroll(INSTAGRAM, 1_000, pagerScroll(dy = -1_300)))
    assertEquals(back, engine.onDetection(INSTAGRAM, 1_000, feed))
  }

  @Test
  fun horizontalAndZeroScrollsAreNotASwipe() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertFalse(engine.onScroll(INSTAGRAM, 1_000, pagerScroll(dy = 100, dx = 2_000)))
    assertFalse(engine.onScroll(INSTAGRAM, 1_100, pagerScroll(dy = 0, dx = 0)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_200, feed))
  }

  @Test
  fun scrollingAnotherViewInsideTheFeedIsNotASwipe() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    // Comments sheet: a different ID, even if it is nearly full screen.
    assertFalse(engine.onScroll(INSTAGRAM, 1_000, ScrollInfo("comments_list", FULL, null, null)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_000, feed))
  }

  @Test
  fun pagerWithoutIdIsMatchedByGeometry() {
    val engine = BlockDecisionEngine(graced.copy())
    val structuralFeed = feedDetection(pagerId = null)
    assertEquals(none, engine.onDetection(TIKTOK, 0, structuralFeed))
    // A half-height sheet is not the pager.
    assertFalse(engine.onScroll(TIKTOK, 1_000, ScrollInfo(null, Bounds(0, 1200, 1080, 2400), null, null)))
    // Full size but starting well below the pager's top is not the pager either.
    assertFalse(engine.onScroll(TIKTOK, 1_100, ScrollInfo(null, Bounds(0, 200, 1080, 2400), null, null)))
    assertTrue(engine.onScroll(TIKTOK, 1_200, ScrollInfo(null, FULL, null, null)))
    assertEquals(back, engine.onDetection(TIKTOK, 1_200, structuralFeed))
  }

  @Test
  fun scrollWithNoSourceCountsOnlyWithAnImmediateFeedDetection() {
    val sourceless = ScrollInfo(null, null, null, null)

    val confirmed = BlockDecisionEngine(graced)
    assertEquals(none, confirmed.onDetection(INSTAGRAM, 0, feed))
    assertTrue(confirmed.onScroll(INSTAGRAM, 1_000, sourceless))
    assertEquals(back, confirmed.onDetection(INSTAGRAM, 1_010, feed))

    val unconfirmed = BlockDecisionEngine(graced)
    assertEquals(none, unconfirmed.onDetection(INSTAGRAM, 0, feed))
    assertTrue(unconfirmed.onScroll(INSTAGRAM, 1_000, sourceless))
    assertEquals(none, unconfirmed.onDetection(INSTAGRAM, 1_010, NOT_FEED))
    assertEquals(none, unconfirmed.onDetection(INSTAGRAM, 1_400, feed))
  }

  @Test
  fun swipeIsConfirmedByALaterRetryCheckWhileTheTreeIsInFlux() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertTrue(engine.onScroll(INSTAGRAM, 1_000, pagerScroll))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_000, NOT_FEED))
    assertEquals(back, engine.onDetection(INSTAGRAM, 1_250, feed))
  }

  @Test
  fun unconfirmedSwipeExpires() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertTrue(engine.onScroll(INSTAGRAM, 1_000, pagerScroll))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_000, feedDetection(exclusion = Exclusion.DM_COMPOSE)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 2_600, feed))
    // Counting starts again; the next swipe blocks.
    assertTrue(engine.onScroll(INSTAGRAM, 3_000, pagerScroll))
    assertEquals(back, engine.onDetection(INSTAGRAM, 3_000, feed))
  }

  @Test
  fun briefFlickerKeepsTheSameVisit() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertFalse(engine.onScroll(INSTAGRAM, 1_000, pagerScroll(dy = 700)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_050, NOT_FEED))
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_250, feed))
    // Still the same visit: the earlier 700 px counts and no new settle window applies.
    assertTrue(engine.onScroll(INSTAGRAM, 1_300, pagerScroll(dy = 600)))
    assertEquals(back, engine.onDetection(INSTAGRAM, 1_300, feed))
  }

  @Test
  fun leavingTheFeedForLongStartsANewVisit() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertFalse(engine.onScroll(INSTAGRAM, 1_000, pagerScroll(dy = 700)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 2_000, NOT_FEED))
    // Scrolls after the debounce belong to the other screen.
    assertFalse(engine.onScroll(INSTAGRAM, 4_000, pagerScroll))
    assertEquals(none, engine.onDetection(INSTAGRAM, 10_000, feed))
    // New visit: travel restarts from zero and the settle window applies again.
    assertFalse(engine.onScroll(INSTAGRAM, 10_100, pagerScroll(dy = 600)))
    assertFalse(engine.onScroll(INSTAGRAM, 10_500, pagerScroll(dy = 600)))
    assertTrue(engine.onScroll(INSTAGRAM, 10_600, pagerScroll(dy = 600)))
    assertEquals(back, engine.onDetection(INSTAGRAM, 10_600, feed))
  }

  @Test
  fun feedUnderAComposeBoxStaysTheSameVisit() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    // The user types a comment for ten seconds: no block, and no fresh grace afterwards.
    assertEquals(none, engine.onDetection(INSTAGRAM, 1_000, feedDetection(exclusion = Exclusion.DM_COMPOSE)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 11_000, feedDetection(exclusion = Exclusion.DM_COMPOSE)))
    assertEquals(none, engine.onDetection(INSTAGRAM, 11_100, feed))
    assertTrue(engine.onScroll(INSTAGRAM, 11_150, pagerScroll))
    assertEquals(back, engine.onDetection(INSTAGRAM, 11_150, feed))
  }

  @Test
  fun graceOffIgnoresScrollsEntirely() {
    val engine = BlockDecisionEngine(enabled)
    assertFalse(engine.onScroll(INSTAGRAM, 1_000, pagerScroll))
  }

  // ---- apps whose feed is the launch screen ---------------------------------------------------

  @Test
  fun tiktokAlwaysWaitsForTheFirstSwipeEvenWithGraceOff() {
    val engine = BlockDecisionEngine(enabled)
    val tiktokFeed = feedDetection(pagerId = null)
    assertEquals(none, engine.onDetection(TIKTOK, 0, tiktokFeed))
    assertEquals(none, engine.onDetection(TIKTOK, 30_000, tiktokFeed))
    assertTrue(engine.onScroll(TIKTOK, 31_000, ScrollInfo(null, FULL, 0, 1_400)))
    assertEquals(back, engine.onDetection(TIKTOK, 31_000, tiktokFeed))
  }

  @Test
  fun visitsArePerApp() {
    val engine = BlockDecisionEngine(graced)
    assertEquals(none, engine.onDetection(INSTAGRAM, 0, feed))
    assertEquals(none, engine.onDetection(YOUTUBE, 100, feedDetection(pagerId = "reel_recycler")))
    // A swipe in YouTube does not use up Instagram's grace.
    assertTrue(engine.onScroll(YOUTUBE, 1_000, ScrollInfo("reel_recycler", FULL, null, null)))
    assertEquals(back, engine.onDetection(YOUTUBE, 1_000, feedDetection(pagerId = "reel_recycler")))
    assertEquals(none, engine.onDetection(INSTAGRAM, 3_000, feed))
  }
}
