package app.tattva.shield.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class RetryPolicyTest {
  private val burst = listOf(100L, 250L, 500L)

  @Test
  fun retryOffsetsAreTheOnesInThePdr() {
    assertEquals(burst, RetryPolicy.DEFAULT_OFFSETS_MS)
    assertEquals(burst, RetryPolicy().offsetsMs)
  }

  @Test
  fun windowStateChangeEvaluatesNowAndSchedulesTheBurst() {
    val plan = RetryPolicy().onEvent(EventKind.WINDOW_STATE_CHANGED, nowMs = 1_000)
    assertTrue(plan.evaluateNow)
    assertEquals(burst, plan.scheduleOffsetsMs)
  }

  @Test
  fun contentChangesDuringAPendingBurstCostNothing() {
    val policy = RetryPolicy()
    policy.onEvent(EventKind.WINDOW_STATE_CHANGED, nowMs = 1_000)
    for (t in 1_001L..1_499L step 7) {
      val plan = policy.onEvent(EventKind.WINDOW_CONTENT_CHANGED, nowMs = t)
      assertFalse(plan.evaluateNow)
      assertTrue(plan.scheduleOffsetsMs.isEmpty())
    }
  }

  @Test
  fun contentChangeAfterTheBurstStartsANewOne() {
    val policy = RetryPolicy()
    policy.onEvent(EventKind.WINDOW_STATE_CHANGED, nowMs = 1_000)
    val plan = policy.onEvent(EventKind.WINDOW_CONTENT_CHANGED, nowMs = 1_500)
    assertTrue(plan.evaluateNow)
    assertEquals(burst, plan.scheduleOffsetsMs)
    assertFalse(policy.onEvent(EventKind.WINDOW_CONTENT_CHANGED, nowMs = 1_999).evaluateNow)
    assertTrue(policy.onEvent(EventKind.WINDOW_CONTENT_CHANGED, nowMs = 2_000).evaluateNow)
  }

  @Test
  fun aFloodOfContentChangesIsBoundedToOneEvaluationPerBurst() {
    val policy = RetryPolicy()
    var evaluations = 0
    var bursts = 0
    for (t in 0L until 5_000L step 10) {
      val plan = policy.onEvent(EventKind.WINDOW_CONTENT_CHANGED, nowMs = t)
      if (plan.evaluateNow) evaluations++
      if (plan.scheduleOffsetsMs.isNotEmpty()) bursts++
    }
    assertEquals(10, evaluations)
    assertEquals(10, bursts)
  }

  @Test
  fun scrollEvaluationsAreThrottledButAlwaysRescheduleTheBurst() {
    val policy = RetryPolicy()
    val first = policy.onEvent(EventKind.VIEW_SCROLLED, nowMs = 1_000)
    assertTrue(first.evaluateNow)
    val second = policy.onEvent(EventKind.VIEW_SCROLLED, nowMs = 1_016)
    assertFalse(second.evaluateNow)
    assertEquals(burst, second.scheduleOffsetsMs)
    assertTrue(policy.onEvent(EventKind.VIEW_SCROLLED, nowMs = 1_100).evaluateNow)
  }

  @Test
  fun aCompletedSwipeIsEvaluatedDespiteTheThrottle() {
    val policy = RetryPolicy()
    policy.onEvent(EventKind.VIEW_SCROLLED, nowMs = 1_000)
    assertTrue(policy.onEvent(EventKind.VIEW_SCROLLED, nowMs = 1_005, force = true).evaluateNow)
  }

  @Test
  fun retryChecksEvaluateWithoutSchedulingMore() {
    val policy = RetryPolicy()
    policy.onEvent(EventKind.WINDOW_STATE_CHANGED, nowMs = 1_000)
    for (offset in burst) {
      val plan = policy.onEvent(EventKind.RETRY_CHECK, nowMs = 1_000 + offset)
      assertTrue(plan.evaluateNow)
      assertTrue(plan.scheduleOffsetsMs.isEmpty())
    }
  }

  @Test
  fun resetForgetsThePendingBurst() {
    val policy = RetryPolicy()
    policy.onEvent(EventKind.WINDOW_STATE_CHANGED, nowMs = 1_000)
    policy.reset()
    assertTrue(policy.onEvent(EventKind.WINDOW_CONTENT_CHANGED, nowMs = 1_001).evaluateNow)
  }

  @Test
  fun rejectsUnsortedOrEmptyOffsets() {
    assertThrows(IllegalArgumentException::class.java) { RetryPolicy(offsetsMs = emptyList()) }
    assertThrows(IllegalArgumentException::class.java) { RetryPolicy(offsetsMs = listOf(250, 100)) }
    assertThrows(IllegalArgumentException::class.java) { RetryPolicy(offsetsMs = listOf(0, 100)) }
  }
}
