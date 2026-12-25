package app.tattva.shield.service

import android.graphics.Rect
import android.os.Build
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction
import app.tattva.shield.engine.Bounds
import app.tattva.shield.engine.NodeSnapshot
import app.tattva.shield.engine.ScrollInfo

/**
 * The only code that touches `AccessibilityNodeInfo`. It copies geometry, class
 * name, resource entry name and a few flags into [NodeSnapshot].
 *
 * It never calls `getText()`, `getContentDescription()`, `getHintText()` or any
 * other accessor that returns what the user reads or types, and it logs nothing.
 */
internal object AccessibilityNodeAdapter {
  /** Hard caps so a huge tree cannot stall the service. */
  private const val MAX_NODES = 800
  private const val MAX_DEPTH = 40

  class Tree(val root: NodeSnapshot, val width: Int, val height: Int, val originX: Int, val originY: Int)

  /**
   * Snapshots the window under [root]. Bounds are made relative to the window's
   * own top-left corner, so split-screen and freeform windows are judged by
   * their own size, not the display's.
   */
  fun snapshot(root: AccessibilityNodeInfo): Tree? {
    val rect = Rect()
    root.getBoundsInScreen(rect)
    if (rect.width() <= 0 || rect.height() <= 0) return null
    val originX = rect.left
    val originY = rect.top
    val budget = intArrayOf(MAX_NODES)
    val node = convert(root, 0, budget, originX, originY, Rect())
    return Tree(node, rect.width(), rect.height(), originX, originY)
  }

  private fun convert(
    node: AccessibilityNodeInfo,
    depth: Int,
    budget: IntArray,
    originX: Int,
    originY: Int,
    scratch: Rect,
  ): NodeSnapshot {
    budget[0]--
    node.getBoundsInScreen(scratch)
    val bounds = Bounds(scratch.left - originX, scratch.top - originY, scratch.right - originX, scratch.bottom - originY)
    val visible = node.isVisibleToUser

    var up = false
    var down = false
    var left = false
    var right = false
    for (action in node.actionList) {
      when (action.id) {
        AccessibilityAction.ACTION_SCROLL_UP.id -> up = true
        AccessibilityAction.ACTION_SCROLL_DOWN.id -> down = true
        AccessibilityAction.ACTION_SCROLL_LEFT.id -> left = true
        AccessibilityAction.ACTION_SCROLL_RIGHT.id -> right = true
      }
    }
    val directional = up || down || left || right

    val children = ArrayList<NodeSnapshot>()
    // Invisible subtrees (off-screen pager pages, hidden fragments) are not walked at all.
    if (visible && depth < MAX_DEPTH) {
      val count = node.childCount
      for (i in 0 until count) {
        if (budget[0] <= 0) break
        val child = try {
          node.getChild(i)
        } catch (_: RuntimeException) {
          null
        } ?: continue
        try {
          children.add(convert(child, depth + 1, budget, originX, originY, scratch))
        } finally {
          recycle(child)
        }
      }
    }

    return NodeSnapshot(
      className = node.className?.toString(),
      viewId = entryName(node.viewIdResourceName),
      bounds = bounds,
      isVisible = visible,
      isScrollable = node.isScrollable,
      isClickable = node.isClickable,
      isEditable = node.isEditable,
      scrollsVertically = if (directional) up || down else null,
      scrollsHorizontally = if (directional) left || right else null,
      drawingOrder = node.drawingOrder,
      children = children,
    )
  }

  /** `com.example:id/name` -> `name`. */
  fun entryName(resourceName: String?): String? {
    if (resourceName.isNullOrEmpty()) return null
    val slash = resourceName.lastIndexOf('/')
    return if (slash >= 0 && slash < resourceName.length - 1) resourceName.substring(slash + 1) else resourceName
  }

  /** What a `TYPE_VIEW_SCROLLED` event says about its source, in the same window-relative coordinates as [snapshot]. */
  fun scrollInfo(event: AccessibilityEvent, originX: Int, originY: Int): ScrollInfo {
    var viewId: String? = null
    var bounds: Bounds? = null
    val source = try {
      event.source
    } catch (_: RuntimeException) {
      null
    }
    if (source != null) {
      try {
        val rect = Rect()
        source.getBoundsInScreen(rect)
        viewId = entryName(source.viewIdResourceName)
        bounds = Bounds(rect.left - originX, rect.top - originY, rect.right - originX, rect.bottom - originY)
      } catch (_: RuntimeException) {
        // A stale node: treat the scroll as having no usable source.
      } finally {
        recycle(source)
      }
    }
    val dx = event.scrollDeltaX
    val dy = event.scrollDeltaY
    // AccessibilityRecord reports -1 for both when the view did not set a delta.
    val unknown = dx == -1 && dy == -1
    return ScrollInfo(viewId, bounds, if (unknown) null else dx, if (unknown) null else dy)
  }

  fun recycle(node: AccessibilityNodeInfo) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      @Suppress("DEPRECATION")
      node.recycle()
    }
  }
}
