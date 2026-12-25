package app.tattva.shield.engine

import app.tattva.shield.engine.Screens.FULL
import app.tattva.shield.engine.Screens.INSTAGRAM
import app.tattva.shield.engine.Screens.node
import app.tattva.shield.engine.Screens.page
import app.tattva.shield.engine.Screens.pager
import app.tattva.shield.engine.Screens.railButtons
import app.tattva.shield.engine.Screens.screen
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class SelectorTableTest {
  private fun entry(min: Long, max: Long, pagerId: String, railPrefix: String, packageName: String = INSTAGRAM) = SelectorEntry(
    packageName = packageName,
    minVersionCode = min,
    maxVersionCode = max,
    feedPagerIds = setOf(pagerId),
    actionRailIds = setOf("${railPrefix}_like", "${railPrefix}_share"),
    minActionRailMatches = 2,
    dmComposeIds = emptySet(),
    landscapePlayerIds = emptySet(),
    provenance = Provenance.RECALLED_UNVERIFIED,
  )

  private val old = entry(100, 199, "old_pager", "old")
  private val mid = entry(200, 299, "mid_pager", "mid")
  private val new = entry(400, Long.MAX_VALUE, "new_pager", "new")
  private val table = SelectorTable(listOf(new, old, mid))

  @Test
  fun selectsTheEntryWhoseRangeHoldsTheVersionCode() {
    assertSame(old, table.select(INSTAGRAM, 100))
    assertSame(old, table.select(INSTAGRAM, 150))
    assertSame(old, table.select(INSTAGRAM, 199))
    assertSame(mid, table.select(INSTAGRAM, 200))
    assertSame(mid, table.select(INSTAGRAM, 299))
    assertSame(new, table.select(INSTAGRAM, 400))
    assertSame(new, table.select(INSTAGRAM, 9_999_999_999L))
  }

  @Test
  fun returnsNullOutsideEveryRange() {
    assertNull(table.select(INSTAGRAM, 99))
    assertNull(table.select(INSTAGRAM, 300))
    assertNull(table.select(INSTAGRAM, 399))
  }

  @Test
  fun returnsNullForAnotherPackage() {
    assertNull(table.select("com.whatsapp", 150))
    assertNull(table.select(Screens.YOUTUBE, 150))
  }

  @Test
  fun rejectsOverlappingRanges() {
    assertThrows(IllegalArgumentException::class.java) {
      SelectorTable(listOf(entry(100, 200, "a", "a"), entry(200, 300, "b", "b")))
    }
  }

  @Test
  fun sameRangeInDifferentPackagesIsFine() {
    val both = SelectorTable(listOf(entry(1, 9, "a", "a"), entry(1, 9, "b", "b", packageName = Screens.YOUTUBE)))
    assertEquals("a", both.select(INSTAGRAM, 5)!!.feedPagerIds.single())
    assertEquals("b", both.select(Screens.YOUTUBE, 5)!!.feedPagerIds.single())
  }

  @Test
  fun rejectsAnEmptyRange() {
    assertThrows(IllegalArgumentException::class.java) { entry(10, 9, "a", "a") }
  }

  /** A screen only the ID match can recognise: two rail buttons are too few for the structural rule. */
  private fun twoButtonReels(pagerId: String, railPrefix: String, versionCode: Long): ScreenSnapshot {
    val rail = railButtons(ids = listOf("${railPrefix}_like", "${railPrefix}_share"))
    return screen(INSTAGRAM, node(FULL, children = listOf(pager(id = pagerId, page = page(rail)))), versionCode)
  }

  @Test
  fun detectorUsesTheIdsOfTheMatchingVersionRange() {
    val detector = FeedDetector(table)

    val oldBuild = detector.detect(twoButtonReels("old_pager", "old", versionCode = 150))
    assertTrue(oldBuild.isFeed)
    assertEquals(MatchSource.SELECTOR, oldBuild.matchedBy)
    assertSame(old, oldBuild.selectorEntry)

    val newBuild = detector.detect(twoButtonReels("new_pager", "new", versionCode = 450))
    assertTrue(newBuild.isFeed)
    assertSame(new, newBuild.selectorEntry)
  }

  @Test
  fun idsOfAnotherVersionRangeDoNotMatch() {
    val detector = FeedDetector(table)
    // An old-layout tree reported by a new versionCode: the "new" entry applies and its rail IDs are absent.
    val detection = detector.detect(twoButtonReels("old_pager", "old", versionCode = 450))
    assertSame(new, detection.selectorEntry)
    assertEquals(SignalSource.NONE, detection.rail)
    assertFalse(detection.isFeed)
  }

  @Test
  fun defaultTableCoversExactlyTheThreeTargetApps() {
    for (app in TargetApp.entries) {
      for (versionCode in listOf(0L, 1L, 400_000_000L, Long.MAX_VALUE)) {
        val selected = DefaultSelectorTable.table.select(app.packageName, versionCode)
        assertNotNull("${app.packageName} @ $versionCode", selected)
        assertEquals(app.packageName, selected!!.packageName)
      }
    }
    assertNull(DefaultSelectorTable.table.select("com.whatsapp", 1))
    assertEquals(
      setOf("com.instagram.android", "com.google.android.youtube", "com.zhiliaoapp.musically"),
      TargetApp.entries.map { it.packageName }.toSet(),
    )
  }

  @Test
  fun noShippedEntryClaimsToBeVerified() {
    // Flip this deliberately, entry by entry, once IDs are checked on a device.
    val shipped = listOf(DefaultSelectorTable.instagram, DefaultSelectorTable.youtube, DefaultSelectorTable.tiktok)
    assertTrue(shipped.none { it.provenance == Provenance.VERIFIED_ON_DEVICE })
    assertEquals(Provenance.STRUCTURAL_ONLY, DefaultSelectorTable.tiktok.provenance)
    assertTrue(DefaultSelectorTable.tiktok.feedPagerIds.isEmpty())
  }

  @Test
  fun targetAppLookup() {
    assertEquals(TargetApp.INSTAGRAM, TargetApp.fromPackage("com.instagram.android"))
    assertNull(TargetApp.fromPackage("com.android.chrome"))
    assertNull(TargetApp.fromPackage(null))
    assertTrue(TargetApp.TIKTOK.feedIsLaunchSurface)
    assertFalse(TargetApp.INSTAGRAM.feedIsLaunchSurface)
  }
}
