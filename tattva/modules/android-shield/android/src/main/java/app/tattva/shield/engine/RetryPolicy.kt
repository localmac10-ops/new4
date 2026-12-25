package app.tattva.shield.engine

/**
 * Bounded incremental retry checks (PDR 7.2): after a relevant event the screen is
 * checked again at +100 ms, +250 ms and +500 ms, because Reels/Shorts screens
 * hydrate asynchronously and the first tree is often incomplete.
 *
 * The work is bounded: at most one burst is pending at a time, and a flood of
 * `TYPE_WINDOW_CONTENT_CHANGED` events (video progress bars) during a pending
 * burst costs nothing, because the burst already covers it.
 */
class RetryPolicy(
  val offsetsMs: List<Long> = DEFAULT_OFFSETS_MS,
  private val minScrollEvaluationIntervalMs: Long = 100,
) {
  data class Plan(
    /** Read the window content and run a detection right now. */
    val evaluateNow: Boolean,
    /** Cancel pending retry checks and schedule these offsets (empty: leave the pending burst alone). */
    val scheduleOffsetsMs: List<Long>,
  )

  private var burstEndsAtMs = Long.MIN_VALUE
  private var lastEvaluationAtMs = Long.MIN_VALUE

  init {
    require(offsetsMs.isNotEmpty() && offsetsMs == offsetsMs.sorted() && offsetsMs.first() > 0) {
      "Retry offsets must be positive and ascending"
    }
  }

  /** @param force a scroll event that just completed a swipe must be evaluated regardless of throttling. */
  fun onEvent(kind: EventKind, nowMs: Long, force: Boolean = false): Plan {
    val evaluate = when (kind) {
      EventKind.WINDOW_STATE_CHANGED -> true
      EventKind.VIEW_SCROLLED -> force || elapsedSinceEvaluation(nowMs) >= minScrollEvaluationIntervalMs
      EventKind.WINDOW_CONTENT_CHANGED -> nowMs >= burstEndsAtMs
      EventKind.RETRY_CHECK -> true
    }
    val schedule = when (kind) {
      EventKind.WINDOW_STATE_CHANGED, EventKind.VIEW_SCROLLED -> true
      EventKind.WINDOW_CONTENT_CHANGED -> evaluate
      EventKind.RETRY_CHECK -> false
    }
    if (evaluate) lastEvaluationAtMs = nowMs
    if (schedule) burstEndsAtMs = nowMs + offsetsMs.last()
    return Plan(evaluate, if (schedule) offsetsMs else emptyList())
  }

  /** A block was issued or the service stopped watching: nothing is pending any more. */
  fun reset() {
    burstEndsAtMs = Long.MIN_VALUE
    lastEvaluationAtMs = Long.MIN_VALUE
  }

  private fun elapsedSinceEvaluation(nowMs: Long): Long =
    if (lastEvaluationAtMs == Long.MIN_VALUE) Long.MAX_VALUE else nowMs - lastEvaluationAtMs

  companion object {
    val DEFAULT_OFFSETS_MS: List<Long> = listOf(100L, 250L, 500L)
  }
}
