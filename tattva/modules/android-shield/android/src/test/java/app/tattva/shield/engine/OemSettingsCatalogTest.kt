package app.tattva.shield.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class OemSettingsCatalogTest {
  @Test
  fun vendorFromManufacturer() {
    assertEquals(OemVendor.XIAOMI, OemSettingsCatalog.vendorFor("Xiaomi"))
    assertEquals(OemVendor.XIAOMI, OemSettingsCatalog.vendorFor("Redmi"))
    assertEquals(OemVendor.XIAOMI, OemSettingsCatalog.vendorFor("POCO"))
    assertEquals(OemVendor.SAMSUNG, OemSettingsCatalog.vendorFor("samsung"))
    assertEquals(OemVendor.OPPO, OemSettingsCatalog.vendorFor("OPPO"))
    assertEquals(OemVendor.OPPO, OemSettingsCatalog.vendorFor("realme"))
    assertEquals(OemVendor.VIVO, OemSettingsCatalog.vendorFor("vivo"))
    assertEquals(OemVendor.VIVO, OemSettingsCatalog.vendorFor("iQOO"))
    assertEquals(OemVendor.ONEPLUS, OemSettingsCatalog.vendorFor("OnePlus"))
    assertEquals(OemVendor.GENERIC, OemSettingsCatalog.vendorFor("Google"))
    assertEquals(OemVendor.GENERIC, OemSettingsCatalog.vendorFor(""))
    assertEquals(OemVendor.GENERIC, OemSettingsCatalog.vendorFor(null))
  }

  @Test
  fun brandIsUsedWhenTheManufacturerIsTheParentCompany() {
    assertEquals(OemVendor.XIAOMI, OemSettingsCatalog.vendorFor("Xiaomi", "POCO"))
    assertEquals(OemVendor.VIVO, OemSettingsCatalog.vendorFor("vivo", "iQOO"))
    assertEquals(OemVendor.ONEPLUS, OemSettingsCatalog.vendorFor("OPPO", "OnePlus"))
    assertEquals(OemVendor.OPPO, OemSettingsCatalog.vendorFor("OPPO", "realme"))
  }

  @Test
  fun jsValuesMatchAndroidOemVendorInShieldCopy() {
    assertEquals(
      listOf("xiaomi", "samsung", "oppo", "vivo", "oneplus", "generic"),
      OemVendor.entries.map { it.jsValue },
    )
  }

  /** Step counts of `ShieldCopy.oemFixInstructions` in src/core/copy/ShieldCopy.ts. */
  @Test
  fun stepCountsLineUpWithTheWizardCopy() {
    val expected = mapOf(
      OemVendor.XIAOMI to 3,
      OemVendor.SAMSUNG to 2,
      OemVendor.OPPO to 2,
      OemVendor.VIVO to 2,
      OemVendor.ONEPLUS to 2,
      OemVendor.GENERIC to 1,
    )
    for (vendor in OemVendor.entries) {
      assertEquals(vendor.name, expected.getValue(vendor), OemSettingsCatalog.stepsFor(vendor).size)
    }
  }

  @Test
  fun gestureOnlyStepsHaveNoDeepLink() {
    assertTrue(OemSettingsCatalog.step(OemVendor.XIAOMI, 2)!!.targets.isEmpty())
    assertTrue(OemSettingsCatalog.step(OemVendor.ONEPLUS, 1)!!.targets.isEmpty())
  }

  @Test
  fun everyOtherStepEndsInAStockAndroidFallback() {
    for (vendor in OemVendor.entries) {
      for (step in OemSettingsCatalog.stepsFor(vendor)) {
        if (step.targets.isEmpty()) continue
        val last = step.targets.last()
        assertTrue("$vendor", last is SettingsTarget.AppDetails || last is SettingsTarget.BatteryOptimizationList)
      }
    }
  }

  @Test
  fun outOfRangeStepIsNull() {
    assertNull(OemSettingsCatalog.step(OemVendor.GENERIC, 1))
    assertNull(OemSettingsCatalog.step(OemVendor.SAMSUNG, -1))
    assertNotNull(OemSettingsCatalog.step(OemVendor.GENERIC, 0))
  }

  @Test
  fun xiaomiBatteryStepPassesOurPackageName() {
    val component = OemSettingsCatalog.step(OemVendor.XIAOMI, 1)!!.targets.first() as SettingsTarget.Component
    assertEquals(listOf("package_name"), component.packageExtraKeys)
  }
}
