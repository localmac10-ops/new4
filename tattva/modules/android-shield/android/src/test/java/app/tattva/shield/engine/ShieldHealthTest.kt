package app.tattva.shield.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ShieldHealthTest {
  private val wanted = ShieldRules(blockingEnabled = true, disclosureAccepted = true)
  private val now = 1_000_000_000L
  private val minute = 60_000L

  @Test
  fun idleWhenTheUserDoesNotWantBlocking() {
    assertEquals(ShieldHealth.IDLE, ShieldHealth.evaluate(wanted.copy(blockingEnabled = false), false, null, now))
    assertEquals(ShieldHealth.IDLE, ShieldHealth.evaluate(wanted.copy(disclosureAccepted = false), false, null, now))
    assertFalse(ShieldHealth.IDLE.needsRepair)
  }

  @Test
  fun disabledWhenTheServiceLeftTheEnabledList() {
    val health = ShieldHealth.evaluate(wanted, serviceEnabled = false, lastHeartbeatMs = now, nowMs = now)
    assertEquals(ShieldHealth.SERVICE_DISABLED, health)
    assertTrue(health.needsRepair)
  }

  @Test
  fun stalledWhenEnabledButSilent() {
    assertEquals(ShieldHealth.SERVICE_STALLED, ShieldHealth.evaluate(wanted, true, null, now))
    assertEquals(ShieldHealth.SERVICE_STALLED, ShieldHealth.evaluate(wanted, true, now - 16 * minute, now))
    assertTrue(ShieldHealth.SERVICE_STALLED.needsRepair)
  }

  @Test
  fun healthyWithAFreshHeartbeat() {
    assertEquals(ShieldHealth.HEALTHY, ShieldHealth.evaluate(wanted, true, now, now))
    assertEquals(ShieldHealth.HEALTHY, ShieldHealth.evaluate(wanted, true, now - 15 * minute, now))
    assertFalse(ShieldHealth.HEALTHY.needsRepair)
  }

  @Test
  fun aHeartbeatFromTheFutureIsNotStale() {
    assertEquals(ShieldHealth.HEALTHY, ShieldHealth.evaluate(wanted, true, now + 3_600_000, now))
  }

  @Test
  fun customStaleWindow() {
    assertEquals(ShieldHealth.SERVICE_STALLED, ShieldHealth.evaluate(wanted, true, now - 2_000, now, staleAfterMs = 1_000))
  }
}
