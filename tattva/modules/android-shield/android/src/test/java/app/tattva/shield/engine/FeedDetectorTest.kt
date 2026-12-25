package app.tattva.shield.engine

import app.tattva.shield.engine.Screens.FULL
import app.tattva.shield.engine.Screens.H
import app.tattva.shield.engine.Screens.INSTAGRAM
import app.tattva.shield.engine.Screens.W
import app.tattva.shield.engine.Screens.YOUTUBE
import app.tattva.shield.engine.Screens.node
import app.tattva.shield.engine.Screens.page
import app.tattva.shield.engine.Screens.pager
import app.tattva.shield.engine.Screens.railButtons
import app.tattva.shield.engine.Screens.screen
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FeedDetectorTest {
  private val detector = FeedDetector()

  // ---- feed detected --------------------------------------------------------------------------

  @Test
  fun instagramReelsDetectedBySelectorIds() {
    val detection = detector.detect(Screens.instagramReels())
    assertTrue(detection.isFeed)
    assertEquals(MatchSource.SELECTOR, detection.matchedBy)
    assertEquals("clips_viewer_view_pager", detection.pagerViewId)
    assertEquals(FULL, detection.pagerBounds)
    assertNull(detection.exclusion)
  }

  @Test
  fun youtubeShortsPagerByIdAndRailByStructure() {
    val detection = detector.detect(Screens.youtubeShorts())
    assertTrue(detection.isFeed)
    assertEquals(SignalSource.SELECTOR, detection.pager)
    assertEquals(SignalSource.STRUCTURAL, detection.rail)
    assertEquals(MatchSource.MIXED, detection.matchedBy)
  }

  @Test
  fun tiktokFeedDetectedByStructureOnly() {
    val detection = detector.detect(Screens.tiktokFeed())
    assertTrue(detection.isFeed)
    assertEquals(MatchSource.STRUCTURAL, detection.matchedBy)
    assertNull(detection.pagerViewId)
  }

  // ---- both positive signals are required -----------------------------------------------------

  @Test
  fun homeFeedListIsNotAFeed() {
    val detection = detector.detect(Screens.homeFeedList())
    assertFalse(detection.isFeed)
    assertEquals(SignalSource.NONE, detection.pager)
    assertEquals(SignalSource.NONE, detection.rail)
  }

  @Test
  fun pagerWithoutRailIsNotAFeed() {
    val root = node(FULL, children = listOf(pager(id = "clips_viewer_view_pager", page = page(emptyList()))))
    val detection = detector.detect(screen(INSTAGRAM, root))
    assertEquals(SignalSource.SELECTOR, detection.pager)
    assertEquals(SignalSource.NONE, detection.rail)
    assertFalse(detection.hasFeedSignature)
    assertFalse(detection.isFeed)
  }

  @Test
  fun railWithoutPagerIsNotAFeed() {
    val root = node(FULL, children = railButtons())
    val detection = detector.detect(screen(YOUTUBE, root))
    assertEquals(SignalSource.NONE, detection.pager)
    assertEquals(SignalSource.STRUCTURAL, detection.rail)
    assertFalse(detection.isFeed)
  }

  @Test
  fun horizontalStoriesPagerIsNotAFeed() {
    val stories = pager(page = page(railButtons()), vertical = false, horizontal = true)
    val detection = detector.detect(screen(INSTAGRAM, node(FULL, children = listOf(stories))))
    assertEquals(SignalSource.NONE, detection.pager)
    assertFalse(detection.isFeed)
  }

  @Test
  fun twoRightEdgeButtonsAreNotARail() {
    val root = node(FULL, children = listOf(pager(page = page(railButtons(ids = listOf(null, null))))))
    val detection = detector.detect(screen(YOUTUBE, root))
    assertEquals(SignalSource.NONE, detection.rail)
  }

  @Test
  fun nonClickableColumnIsNotARail() {
    val root = node(FULL, children = listOf(pager(page = page(railButtons(clickable = false)))))
    assertEquals(SignalSource.NONE, detector.detect(screen(YOUTUBE, root)).rail)
  }

  @Test
  fun leftColumnOfButtonsIsNotARail() {
    val left = (0 until 4).map { node(Bounds(40, 1300 + it * 180, 160, 1420 + it * 180), clickable = true) }
    val root = node(FULL, children = listOf(pager(page = page(left))))
    assertEquals(SignalSource.NONE, detector.detect(screen(YOUTUBE, root)).rail)
  }

  @Test
  fun clickableIconInsideClickableWrapperCountsOnce() {
    // Two real slots, each a wrapper with a nested clickable icon: four clickable nodes, two buttons.
    val slots = (0 until 2).flatMap {
      val top = 1300 + it * 200
      listOf(
        node(Bounds(W - 180, top, W - 40, top + 140), clickable = true),
        node(Bounds(W - 170, top + 10, W - 50, top + 130), clickable = true),
      )
    }
    val root = node(FULL, children = listOf(pager(page = page(slots))))
    assertEquals(SignalSource.NONE, detector.detect(screen(YOUTUBE, root)).rail)
  }

  @Test
  fun invisibleFeedIsIgnored() {
    val rail = railButtons(ids = listOf("like_button", "comment_button", "direct_share_button"))
    val hiddenPager = pager(id = "clips_viewer_view_pager", page = page(rail)).copy(isVisible = false)
    val detection = detector.detect(screen(INSTAGRAM, node(FULL, children = listOf(hiddenPager))))
    assertFalse(detection.hasFeedSignature)
  }

  @Test
  fun emptyOrMissingTreeIsNotAFeed() {
    assertFalse(detector.detect(screen(INSTAGRAM, null)).isFeed)
    assertFalse(detector.detect(screen(INSTAGRAM, node(FULL), width = 0, height = 0)).isFeed)
  }

  @Test
  fun selectorRailMustSitOnTheRightSide() {
    // The same IDs in a horizontal action row under a feed post are not a Reels rail.
    val row = listOf("like_button", "comment_button", "direct_share_button").mapIndexed { index, id ->
      node(Bounds(40 + index * 140, 1500, 160 + index * 140, 1620), id = id, clickable = true)
    }
    val root = node(FULL, children = listOf(pager(id = "clips_viewer_view_pager", page = page(row))))
    assertEquals(SignalSource.NONE, detector.detect(screen(INSTAGRAM, root)).rail)
  }

  // ---- DM compose exclusion -------------------------------------------------------------------

  @Test
  fun dmThreadIsNotAFeed() {
    val detection = detector.detect(Screens.instagramDmThread())
    assertFalse(detection.hasFeedSignature)
    assertEquals(Exclusion.DM_COMPOSE, detection.exclusion)
  }

  @Test
  fun composeBoxDrawnOverTheFeedExcludesIt() {
    // Share sheet / reply bar on top of the Reels viewer: intentional sharing must not be blocked.
    val detection = detector.detect(Screens.instagramReels(extraRootChildren = listOf(Screens.dmComposeBox(order = 1))))
    assertTrue(detection.hasFeedSignature)
    assertEquals(Exclusion.DM_COMPOSE, detection.exclusion)
    assertFalse(detection.isFeed)
  }

  @Test
  fun anyVisibleEditableFieldExcludesEvenWithoutAKnownId() {
    val field = Screens.dmComposeBox(order = 1, id = null)
    val root = node(FULL, children = listOf(pager(page = page(railButtons())), field))
    val detection = detector.detect(screen(YOUTUBE, root))
    assertEquals(Exclusion.DM_COMPOSE, detection.exclusion)
    assertFalse(detection.isFeed)
  }

  @Test
  fun composeBoxInsideTheFeedPageExcludesIt() {
    val composer = node(Bounds(40, 2180, 700, 2330), className = "android.widget.EditText", editable = true)
    val root = node(FULL, children = listOf(pager(page = page(railButtons(), extra = listOf(composer)))))
    assertEquals(Exclusion.DM_COMPOSE, detector.detect(screen(YOUTUBE, root)).exclusion)
  }

  @Test
  fun dmThreadLeftUnderneathTheReelViewerDoesNotExclude() {
    // Friend-sent Reel: the thread (with its compose box) is still attached below the viewer.
    val rail = railButtons(ids = listOf("like_button", "comment_button", "direct_share_button"))
    val thread = node(FULL, order = 0, children = listOf(Screens.dmComposeBox()))
    val viewer = node(FULL, order = 1, children = listOf(pager(id = "clips_viewer_view_pager", page = page(rail))))
    val detection = detector.detect(screen(INSTAGRAM, node(FULL, children = listOf(thread, viewer))))
    assertNull(detection.exclusion)
    assertTrue(detection.isFeed)
  }

  @Test
  fun coverOrderFallsBackToChildIndexWhenDrawingOrderIsEqual() {
    val rail = railButtons(ids = listOf("like_button", "comment_button", "direct_share_button"))
    val thread = node(FULL, children = listOf(Screens.dmComposeBox()))
    val viewer = node(FULL, children = listOf(pager(id = "clips_viewer_view_pager", page = page(rail))))
    assertTrue(detector.detect(screen(INSTAGRAM, node(FULL, children = listOf(thread, viewer)))).isFeed)
    assertFalse(detector.detect(screen(INSTAGRAM, node(FULL, children = listOf(viewer, thread)))).isFeed)
  }

  // ---- landscape player exclusion -------------------------------------------------------------

  @Test
  fun landscapeScreenIsNeverAFeed() {
    val rail = (0 until 4).map { node(Bounds(2200, 300 + it * 150, 2320, 420 + it * 150), clickable = true) }
    val wide = Bounds(0, 0, H, W)
    val root = node(wide, children = listOf(pager(page = page(rail, bounds = wide), bounds = wide)))
    val detection = detector.detect(screen(YOUTUBE, root, width = H, height = W))
    assertEquals(Exclusion.LANDSCAPE_PLAYER, detection.exclusion)
    assertFalse(detection.isFeed)
  }

  @Test
  fun regularPlayerByIdExcludes() {
    val player = node(Bounds(0, 100, W, 708), id = "watch_player")
    val root = node(FULL, children = listOf(pager(id = "reel_recycler", page = page(railButtons())), player))
    val detection = detector.detect(screen(YOUTUBE, root))
    assertTrue(detection.hasFeedSignature)
    assertEquals(Exclusion.LANDSCAPE_PLAYER, detection.exclusion)
    assertFalse(detection.isFeed)
  }

  @Test
  fun miniPlayerWithTheSameIdDoesNotExclude() {
    val mini = node(Bounds(0, 2050, 400, 2250), id = "watch_player")
    val root = node(FULL, children = listOf(pager(id = "reel_recycler", page = page(railButtons())), mini))
    assertTrue(detector.detect(screen(YOUTUBE, root)).isFeed)
  }

  @Test
  fun wideVideoSurfaceOutsideThePagerExcludes() {
    val surface = node(Bounds(0, 100, W, 708), className = "android.view.SurfaceView")
    val root = node(FULL, children = listOf(pager(page = page(railButtons())), surface))
    assertEquals(Exclusion.LANDSCAPE_PLAYER, detector.detect(screen(Screens.TIKTOK, root)).exclusion)
  }

  @Test
  fun letterboxedLandscapeClipInsideTheFeedIsStillAFeed() {
    val surface = node(Bounds(0, 900, W, 1508), className = "android.view.TextureView")
    val root = node(FULL, children = listOf(pager(page = page(railButtons(), extra = listOf(surface)))))
    val detection = detector.detect(screen(Screens.TIKTOK, root))
    assertNull(detection.exclusion)
    assertTrue(detection.isFeed)
  }

  // ---- structural fallback --------------------------------------------------------------------

  @Test
  fun structuralFallbackWhenResourceIdsWereRenamed() {
    val rail = railButtons(ids = listOf("x1", "x2", "x3", "x4"))
    val root = node(FULL, children = listOf(pager(id = "renamed_pager", page = page(rail))))
    val detection = detector.detect(screen(INSTAGRAM, root))
    assertTrue(detection.isFeed)
    assertEquals(MatchSource.STRUCTURAL, detection.matchedBy)
    assertEquals("renamed_pager", detection.pagerViewId)
  }

  @Test
  fun structuralFallbackWhenNoSelectorEntryCoversTheVersion() {
    val table = SelectorTable(
      listOf(DefaultSelectorTable.instagram.copy(minVersionCode = 100, maxVersionCode = 200)),
    )
    val detection = FeedDetector(table).detect(Screens.instagramReels(versionCode = 999))
    assertNull(detection.selectorEntry)
    assertTrue(detection.isFeed)
    assertEquals(MatchSource.STRUCTURAL, detection.matchedBy)
  }

  @Test
  fun structuralPagerNeedsAPageSizedChild() {
    // Scrollable, full screen, three children, but none of them page sized: a list, not a pager.
    val rows = (0 until 3).map { node(Bounds(0, it * 800, W, (it + 1) * 800)) }
    val list = node(FULL, scrollable = true, vertical = true, horizontal = false, children = rows)
    val root = node(FULL, children = listOf(list) + railButtons())
    assertEquals(SignalSource.NONE, detector.detect(screen(Screens.TIKTOK, root)).pager)
  }

  @Test
  fun structuralPagerWorksWhenScrollDirectionIsNotExposed() {
    val feed = pager(page = page(railButtons()), vertical = null, horizontal = null)
    assertTrue(detector.detect(screen(Screens.TIKTOK, node(FULL, children = listOf(feed)))).isFeed)
  }
}
