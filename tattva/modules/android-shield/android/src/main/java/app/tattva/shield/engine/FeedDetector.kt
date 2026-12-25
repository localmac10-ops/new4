package app.tattva.shield.engine

/** Where a positive signal came from. */
enum class SignalSource { NONE, SELECTOR, STRUCTURAL }

enum class Exclusion { DM_COMPOSE, LANDSCAPE_PLAYER }

enum class MatchSource { NONE, SELECTOR, STRUCTURAL, MIXED }

data class Detection(
  val pager: SignalSource,
  val rail: SignalSource,
  val exclusion: Exclusion?,
  val pagerBounds: Bounds?,
  val pagerViewId: String?,
  val selectorEntry: SelectorEntry?,
) {
  /** Both positive signatures are on screen, whether or not an exclusion applies. */
  val hasFeedSignature: Boolean get() = pager != SignalSource.NONE && rail != SignalSource.NONE

  /** The multi-signal rule: vertical pager AND right-rail action stack AND no exclusion. */
  val isFeed: Boolean get() = hasFeedSignature && exclusion == null

  val matchedBy: MatchSource
    get() = when {
      !hasFeedSignature -> MatchSource.NONE
      pager == SignalSource.SELECTOR && rail == SignalSource.SELECTOR -> MatchSource.SELECTOR
      pager == SignalSource.STRUCTURAL && rail == SignalSource.STRUCTURAL -> MatchSource.STRUCTURAL
      else -> MatchSource.MIXED
    }

  companion object {
    val NOTHING = Detection(SignalSource.NONE, SignalSource.NONE, null, null, null, null)
  }
}

/** Thresholds of the structural heuristics, as fractions of the screen unless stated otherwise. */
data class StructuralTuning(
  /** A pager found by ID must still be this tall and wide to count. */
  val idPagerMinHeight: Double = 0.60,
  val idPagerMinWidth: Double = 0.90,
  /** A pager found by structure must be this tall and wide. */
  val pagerMinHeight: Double = 0.70,
  val pagerMinWidth: Double = 0.95,
  /** A pager shows one page, or two mid-swipe; a list shows many rows. */
  val pagerMaxVisibleChildren: Int = 3,
  /** Fraction of the pager's own size one visible child must fill. */
  val pageMinHeightOfPager: Double = 0.85,
  val pageMinWidthOfPager: Double = 0.90,
  /** Rail buttons found by ID must have their centre right of this. */
  val idRailMinCenterX: Double = 0.65,
  /** Rail buttons found by structure. */
  val railMinCenterX: Double = 0.78,
  val railMaxItemWidth: Double = 0.25,
  val railMaxItemHeight: Double = 0.15,
  val railMinTop: Double = 0.20,
  val railMaxCenterXSpread: Double = 0.08,
  val railMaxGap: Double = 0.10,
  val railMinItems: Int = 3,
  /** Landscape player: at least this wide, and this much wider than tall. */
  val landscapeMinWidth: Double = 0.80,
  val landscapeMinAspect: Double = 1.2,
  val surfaceLandscapeMinWidth: Double = 0.90,
  val surfaceLandscapeMinAspect: Double = 1.3,
)

/**
 * Decides whether a screen is a Reels/Shorts/TikTok feed.
 *
 * Rule (PDR 7.2): positive vertical-pager signature AND positive right-rail
 * action-stack signature AND no exclusion (DM compose box, landscape player).
 *
 * Each positive signal is looked up by resource ID first, using the selector
 * entry for this `packageName` + `versionCode`. When that entry has no IDs or
 * its IDs are not in the tree (renamed, obfuscated, Litho), the same signal is
 * looked up structurally. Exclusions always check both ways: a false "do not
 * block" is the safe failure.
 */
class FeedDetector(
  private val table: SelectorTable = DefaultSelectorTable.table,
  private val tuning: StructuralTuning = StructuralTuning(),
) {
  private class Located(val node: NodeSnapshot, val path: IntArray, val ancestors: List<NodeSnapshot>)

  fun detect(screen: ScreenSnapshot): Detection {
    val root = screen.root ?: return Detection.NOTHING
    if (screen.screenWidth <= 0 || screen.screenHeight <= 0) return Detection.NOTHING

    val entry = table.select(screen.packageName, screen.versionCode)
    val nodes = ArrayList<Located>()
    collectVisible(root, IntArray(0), emptyList(), nodes)
    if (nodes.isEmpty()) return Detection.NOTHING.copy(selectorEntry = entry)

    val pagerById = entry?.let { findPagerById(nodes, it, screen) }
    val pagerLocated = pagerById ?: findPagerStructurally(nodes, screen)
    val pagerSource = when {
      pagerById != null -> SignalSource.SELECTOR
      pagerLocated != null -> SignalSource.STRUCTURAL
      else -> SignalSource.NONE
    }

    val railSource = when {
      entry != null && hasRailById(nodes, entry, screen) -> SignalSource.SELECTOR
      hasRailStructurally(nodes, screen, pagerLocated?.node?.bounds) -> SignalSource.STRUCTURAL
      else -> SignalSource.NONE
    }

    val exclusion = when {
      hasLandscapePlayer(nodes, entry, screen, pagerLocated) -> Exclusion.LANDSCAPE_PLAYER
      hasDmCompose(nodes, entry, pagerLocated) -> Exclusion.DM_COMPOSE
      else -> null
    }

    return Detection(
      pager = pagerSource,
      rail = railSource,
      exclusion = exclusion,
      pagerBounds = pagerLocated?.node?.bounds,
      pagerViewId = pagerLocated?.node?.viewId,
      selectorEntry = entry,
    )
  }

  private fun collectVisible(node: NodeSnapshot, path: IntArray, ancestors: List<NodeSnapshot>, out: MutableList<Located>) {
    if (!node.isVisible || node.bounds.isEmpty) return
    out.add(Located(node, path, ancestors))
    if (node.children.isEmpty()) return
    val childAncestors = ancestors + node
    node.children.forEachIndexed { index, child ->
      collectVisible(child, path + index, childAncestors, out)
    }
  }

  // ---- positive signal: vertical pager -------------------------------------------------------

  private fun findPagerById(nodes: List<Located>, entry: SelectorEntry, screen: ScreenSnapshot): Located? {
    if (entry.feedPagerIds.isEmpty()) return null
    return nodes
      .filter { located ->
        val node = located.node
        node.viewId != null && node.viewId in entry.feedPagerIds &&
          node.bounds.height >= screen.screenHeight * tuning.idPagerMinHeight &&
          node.bounds.width >= screen.screenWidth * tuning.idPagerMinWidth &&
          !isHorizontalOnly(node)
      }
      // Prefer the innermost match: the pager itself rather than its refresh container.
      .maxByOrNull { it.path.size }
  }

  private fun findPagerStructurally(nodes: List<Located>, screen: ScreenSnapshot): Located? =
    nodes
      .filter { isStructuralPager(it.node, screen) }
      .maxWithOrNull(compareBy<Located> { it.node.bounds.width.toLong() * it.node.bounds.height }.thenBy { it.path.size })

  private fun isHorizontalOnly(node: NodeSnapshot): Boolean =
    node.scrollsVertically == false && node.scrollsHorizontally != false

  private fun isStructuralPager(node: NodeSnapshot, screen: ScreenSnapshot): Boolean {
    if (!node.isScrollable || isHorizontalOnly(node)) return false
    val bounds = node.bounds
    if (bounds.height < screen.screenHeight * tuning.pagerMinHeight) return false
    if (bounds.width < screen.screenWidth * tuning.pagerMinWidth) return false
    val visibleChildren = node.children.filter { it.isVisible && !it.bounds.isEmpty }
    if (visibleChildren.isEmpty() || visibleChildren.size > tuning.pagerMaxVisibleChildren) return false
    return visibleChildren.any { child ->
      child.bounds.height >= bounds.height * tuning.pageMinHeightOfPager &&
        child.bounds.width >= bounds.width * tuning.pageMinWidthOfPager
    }
  }

  // ---- positive signal: right-rail action stack ----------------------------------------------

  private fun hasRailById(nodes: List<Located>, entry: SelectorEntry, screen: ScreenSnapshot): Boolean {
    if (entry.actionRailIds.isEmpty()) return false
    val minCenterX = screen.screenWidth * tuning.idRailMinCenterX
    val matched = HashSet<String>()
    for (located in nodes) {
      val id = located.node.viewId ?: continue
      if (id in entry.actionRailIds && located.node.bounds.centerX >= minCenterX) matched.add(id)
    }
    return matched.size >= entry.minActionRailMatches
  }

  private fun hasRailStructurally(nodes: List<Located>, screen: ScreenSnapshot, pagerBounds: Bounds?): Boolean {
    val width = screen.screenWidth
    val height = screen.screenHeight
    val candidates = nodes
      .map { it.node }
      .filter { node ->
        val b = node.bounds
        node.isClickable &&
          b.centerX >= width * tuning.railMinCenterX &&
          b.width <= width * tuning.railMaxItemWidth &&
          b.height <= height * tuning.railMaxItemHeight &&
          b.top >= height * tuning.railMinTop &&
          (pagerBounds == null || pagerBounds.contains(b))
      }
      .sortedBy { it.bounds.top }
    if (candidates.size < tuning.railMinItems) return false

    // Longest vertical chain of tightly stacked, column-aligned buttons.
    var best = 0
    for (start in candidates.indices) {
      var last = candidates[start].bounds
      var length = 1
      for (i in start + 1 until candidates.size) {
        val next = candidates[i].bounds
        // A clickable icon nested in a clickable wrapper occupies the same slot: skip, keep the chain.
        if (next.verticalOverlap(last) * 2 > minOf(next.height, last.height)) continue
        val aligned = kotlin.math.abs(next.centerX - last.centerX) <= width * tuning.railMaxCenterXSpread
        val gap = next.top - last.bottom
        if (!aligned) continue
        if (gap > height * tuning.railMaxGap) break
        last = next
        length++
      }
      if (length > best) best = length
      if (best >= tuning.railMinItems) return true
    }
    return false
  }

  // ---- negative exclusions -------------------------------------------------------------------

  private fun hasLandscapePlayer(
    nodes: List<Located>,
    entry: SelectorEntry?,
    screen: ScreenSnapshot,
    pager: Located?,
  ): Boolean {
    // A landscape screen is a regular full-screen video: the feeds are portrait only.
    if (screen.screenWidth > screen.screenHeight) return true

    for (located in nodes) {
      val node = located.node
      val b = node.bounds
      val byId = entry != null && node.viewId != null && node.viewId in entry.landscapePlayerIds &&
        b.width >= screen.screenWidth * tuning.landscapeMinWidth &&
        b.width >= b.height * tuning.landscapeMinAspect
      if (byId) return true

      val isVideoSurface = node.className?.let { it.endsWith("SurfaceView") || it.endsWith("TextureView") } == true
      val bySurface = isVideoSurface &&
        b.width >= screen.screenWidth * tuning.surfaceLandscapeMinWidth &&
        b.width >= b.height * tuning.surfaceLandscapeMinAspect &&
        // A letterboxed landscape clip inside the feed pager is still a feed item.
        !(pager != null && isDescendant(located, pager))
      if (bySurface) return true
    }
    return false
  }

  private fun hasDmCompose(nodes: List<Located>, entry: SelectorEntry?, pager: Located?): Boolean {
    for (located in nodes) {
      val node = located.node
      val byId = entry != null && node.viewId != null && node.viewId in entry.dmComposeIds
      if (!byId && !node.isEditable) continue
      // A thread left underneath the Reels viewer is still in the tree. It only counts
      // when the user can actually see it, i.e. the pager is not drawn over it.
      if (pager != null && isCoveredBy(located, pager)) continue
      return true
    }
    return false
  }

  private fun isDescendant(node: Located, ancestor: Located): Boolean {
    if (node.path.size <= ancestor.path.size) return false
    for (i in ancestor.path.indices) if (node.path[i] != ancestor.path[i]) return false
    return true
  }

  /** True when [cover] is drawn above [node] and fully hides its bounds. */
  private fun isCoveredBy(node: Located, cover: Located): Boolean {
    if (!cover.node.bounds.contains(node.node.bounds)) return false
    if (isDescendant(node, cover) || isDescendant(cover, node)) return false
    var depth = 0
    while (depth < node.path.size && depth < cover.path.size && node.path[depth] == cover.path[depth]) depth++
    if (depth >= node.path.size || depth >= cover.path.size) return false
    // Siblings under the last common ancestor decide who is on top.
    val nodeBranch = branchAt(node, depth)
    val coverBranch = branchAt(cover, depth)
    return if (coverBranch.drawingOrder != nodeBranch.drawingOrder) {
      coverBranch.drawingOrder > nodeBranch.drawingOrder
    } else {
      cover.path[depth] > node.path[depth]
    }
  }

  /** The node on [located]'s path that sits at [depth] + 1, i.e. the child of the ancestor at [depth]. */
  private fun branchAt(located: Located, depth: Int): NodeSnapshot =
    if (depth + 1 < located.ancestors.size) located.ancestors[depth + 1] else located.node
}
