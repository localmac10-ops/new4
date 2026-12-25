package app.tattva.shield.engine

/** Synthetic accessibility trees for the engine tests. Geometry is a 1080 x 2400 portrait phone. */
internal object Screens {
  const val W = 1080
  const val H = 2400

  const val INSTAGRAM = "com.instagram.android"
  const val YOUTUBE = "com.google.android.youtube"
  const val TIKTOK = "com.zhiliaoapp.musically"

  val FULL = Bounds(0, 0, W, H)

  fun node(
    bounds: Bounds,
    id: String? = null,
    className: String? = "android.view.ViewGroup",
    visible: Boolean = true,
    scrollable: Boolean = false,
    clickable: Boolean = false,
    editable: Boolean = false,
    vertical: Boolean? = null,
    horizontal: Boolean? = null,
    order: Int = 0,
    children: List<NodeSnapshot> = emptyList(),
  ) = NodeSnapshot(
    className = className,
    viewId = id,
    bounds = bounds,
    isVisible = visible,
    isScrollable = scrollable,
    isClickable = clickable,
    isEditable = editable,
    scrollsVertically = vertical,
    scrollsHorizontally = horizontal,
    drawingOrder = order,
    children = children,
  )

  fun screen(packageName: String, root: NodeSnapshot?, versionCode: Long = 1_000, width: Int = W, height: Int = H) =
    ScreenSnapshot(packageName, versionCode, width, height, root)

  /** A column of [count] buttons hugging the right edge, starting at [top]. */
  fun railButtons(
    ids: List<String?> = listOf(null, null, null, null),
    top: Int = 1300,
    size: Int = 120,
    gap: Int = 60,
    clickable: Boolean = true,
  ): List<NodeSnapshot> = ids.mapIndexed { index, id ->
    val y = top + index * (size + gap)
    node(Bounds(W - 40 - size, y, W - 40, y + size), id = id, clickable = clickable, className = "android.widget.ImageView")
  }

  /** One full-screen page holding a right rail. */
  fun page(rail: List<NodeSnapshot>, extra: List<NodeSnapshot> = emptyList(), bounds: Bounds = FULL) =
    node(bounds, children = rail + extra)

  /** A vertical pager with one visible page. */
  fun pager(
    id: String? = null,
    page: NodeSnapshot,
    bounds: Bounds = FULL,
    vertical: Boolean? = true,
    horizontal: Boolean? = false,
    order: Int = 0,
  ) = node(
    bounds,
    id = id,
    className = "androidx.viewpager.widget.ViewPager",
    scrollable = true,
    vertical = vertical,
    horizontal = horizontal,
    order = order,
    children = listOf(page),
  )

  fun instagramReels(extraRootChildren: List<NodeSnapshot> = emptyList(), versionCode: Long = 1_000): ScreenSnapshot {
    val rail = railButtons(ids = listOf("like_button", "comment_button", "direct_share_button"))
    val root = node(FULL, children = listOf(pager(id = "clips_viewer_view_pager", page = page(rail))) + extraRootChildren)
    return screen(INSTAGRAM, root, versionCode)
  }

  /** Shorts: the pager has a known ID, the action column is Litho (no IDs). */
  fun youtubeShorts(): ScreenSnapshot {
    val root = node(FULL, children = listOf(pager(id = "reel_recycler", page = page(railButtons()))))
    return screen(YOUTUBE, root)
  }

  /** TikTok: no resource IDs at all. */
  fun tiktokFeed(): ScreenSnapshot {
    val rail = railButtons(ids = listOf(null, null, null, null, null), top = 1100)
    val bottomNav = node(Bounds(0, 2250, W, H), children = (0 until 5).map {
      node(Bounds(it * 216, 2250, (it + 1) * 216, H), clickable = true)
    })
    val feed = pager(page = page(rail, bounds = Bounds(0, 0, W, 2250)), bounds = Bounds(0, 0, W, 2250))
    return screen(TIKTOK, node(FULL, children = listOf(feed, bottomNav)))
  }

  /** A normal scrolling home feed: many rows, one overflow button per row at the right edge. */
  fun homeFeedList(packageName: String = INSTAGRAM): ScreenSnapshot {
    val rows = (0 until 4).map { row ->
      val top = 200 + row * 520
      node(
        Bounds(0, top, W, top + 500),
        children = listOf(node(Bounds(W - 140, top + 20, W - 20, top + 140), clickable = true)),
      )
    }
    val list = node(
      Bounds(0, 200, W, 2250),
      className = "androidx.recyclerview.widget.RecyclerView",
      scrollable = true,
      vertical = true,
      horizontal = false,
      children = rows,
    )
    return screen(packageName, node(FULL, children = listOf(list)))
  }

  /** A Direct thread: message list plus the compose box. No pager, no rail. */
  fun instagramDmThread(): ScreenSnapshot {
    val messages = node(
      Bounds(0, 200, W, 2150),
      className = "androidx.recyclerview.widget.RecyclerView",
      scrollable = true,
      vertical = true,
      horizontal = false,
      children = (0 until 6).map { node(Bounds(40, 250 + it * 300, 800, 500 + it * 300)) },
    )
    return screen(INSTAGRAM, node(FULL, children = listOf(messages, dmComposeBox())))
  }

  fun dmComposeBox(order: Int = 0, id: String? = "row_thread_composer_edittext") =
    node(Bounds(40, 2180, W - 200, 2330), id = id, className = "android.widget.EditText", editable = true, order = order)

  val NOT_FEED = Detection.NOTHING

  fun feedDetection(pagerId: String? = "clips_viewer_view_pager", exclusion: Exclusion? = null) = Detection(
    pager = SignalSource.SELECTOR,
    rail = SignalSource.SELECTOR,
    exclusion = exclusion,
    pagerBounds = FULL,
    pagerViewId = pagerId,
    selectorEntry = null,
  )
}
