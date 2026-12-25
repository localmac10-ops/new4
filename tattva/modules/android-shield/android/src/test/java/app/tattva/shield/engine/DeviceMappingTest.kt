package app.tattva.shield.engine

import org.junit.Assert.assertEquals
import org.junit.Test

class DeviceMappingTest {
  @Test
  fun thermalStatusMapsToTheSharedVocabulary() {
    assertEquals("nominal", DeviceMapping.thermalState(0))
    assertEquals("fair", DeviceMapping.thermalState(1))
    assertEquals("fair", DeviceMapping.thermalState(2))
    assertEquals("serious", DeviceMapping.thermalState(3))
    assertEquals("critical", DeviceMapping.thermalState(4))
    assertEquals("critical", DeviceMapping.thermalState(5))
    assertEquals("critical", DeviceMapping.thermalState(6))
  }

  @Test
  fun unknownThermalStatusFailsSafe() {
    assertEquals("nominal", DeviceMapping.thermalState(-1))
    assertEquals("critical", DeviceMapping.thermalState(99))
  }

  @Test
  fun maxRefreshRateIsTheBestSupportedMode() {
    assertEquals(120, DeviceMapping.maxRefreshRateHz(listOf(60f, 90f, 119.88f), 60f))
    assertEquals(90, DeviceMapping.maxRefreshRateHz(listOf(60f), 90f))
    assertEquals(60, DeviceMapping.maxRefreshRateHz(emptyList(), 59.94f))
    assertEquals(60, DeviceMapping.maxRefreshRateHz(emptyList(), 0f))
    assertEquals(60, DeviceMapping.maxRefreshRateHz(listOf(Float.NaN, 30f), Float.POSITIVE_INFINITY))
  }
}
