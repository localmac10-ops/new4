package app.tattva.shield.engine

/**
 * Pure-Kotlin view of an accessibility tree. This package has no `android.*`
 * imports so the whole detection engine runs in JVM unit tests.
 *
 * Privacy by construction: a snapshot carries geometry, class name, resource
 * entry name and a few boolean flags. It has no field for text or content
 * description, so node text can never reach the detector, a log line or disk.
 */
data class Bounds(val left: Int, val top: Int, val right: Int, val bottom: Int) {
  val width: Int get() = (right - left).coerceAtLeast(0)
  val height: Int get() = (bottom - top).coerceAtLeast(0)
  val centerX: Int get() = left + width / 2
  val centerY: Int get() = top + height / 2
  val isEmpty: Boolean get() = width == 0 || height == 0

  fun contains(other: Bounds): Boolean =
    left <= other.left && top <= other.top && right >= other.right && bottom >= other.bottom

  /** Length of the vertical overlap with [other], 0 when they do not overlap. */
  fun verticalOverlap(other: Bounds): Int =
    (minOf(bottom, other.bottom) - maxOf(top, other.top)).coerceAtLeast(0)
}

data class NodeSnapshot(
  val className: String? = null,
  /** Resource entry name only, e.g. `clips_viewer_view_pager` (the `pkg:id/` prefix is stripped by the adapter). */
  val viewId: String? = null,
  val bounds: Bounds,
  val isVisible: Boolean = true,
  val isScrollable: Boolean = false,
  val isClickable: Boolean = false,
  val isEditable: Boolean = false,
  /** From the node's scroll actions. Null when the app does not expose directional scroll actions. */
  val scrollsVertically: Boolean? = null,
  val scrollsHorizontally: Boolean? = null,
  /** Drawing order among siblings (higher draws later, i.e. on top). */
  val drawingOrder: Int = 0,
  val children: List<NodeSnapshot> = emptyList(),
)

data class ScreenSnapshot(
  val packageName: String,
  val versionCode: Long,
  val screenWidth: Int,
  val screenHeight: Int,
  val root: NodeSnapshot?,
)
