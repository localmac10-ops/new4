import FamilyControls
import Foundation
import ManagedSettings

/// Turns the saved `FamilyActivitySelection` into ManagedSettings shields.
///
/// Compiled twice from this one file: into the DeviceActivityMonitor extension (this folder) and
/// into the app-side pod (`TattvaShield.podspec` lists it explicitly). Both need the FamilyControls
/// entitlement; the other extensions never touch ManagedSettingsStore and do not compile it.
enum TattvaShieldApplier {
  // MARK: - Selection persistence

  static func loadSelection() -> FamilyActivitySelection? {
    guard let data = TattvaAppGroupStore.selectionData() else {
      return nil
    }
    return try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)
  }

  static func saveSelection(_ selection: FamilyActivitySelection) throws {
    let data = try JSONEncoder().encode(selection)
    TattvaAppGroupStore.setSelectionData(data)
  }

  // MARK: - Shields

  /// Applies the saved selection when the user has blocking on, clears every rule otherwise.
  static func applyFromStore() {
    guard TattvaAppGroupStore.isBlockingEnabled else {
      clear()
      return
    }
    apply(loadSelection() ?? FamilyActivitySelection())
  }

  static func clear() {
    let store = ManagedSettingsStore()
    store.shield.applications = nil
    store.shield.applicationCategories = nil
    store.shield.webDomains = nil
    store.shield.webDomainCategories = nil
    store.webContent.blockedByFilter = nil
  }

  /// True when this app currently has at least one shield or web filter rule in place.
  static var hasActiveRules: Bool {
    let store = ManagedSettingsStore()
    return store.shield.applications != nil
      || store.shield.applicationCategories != nil
      || store.shield.webDomains != nil
      || store.shield.webDomainCategories != nil
      || store.webContent.blockedByFilter != nil
  }

  private static func apply(_ selection: FamilyActivitySelection) {
    let store = ManagedSettingsStore()
    let applications = selection.applicationTokens
    let categories = selection.categoryTokens
    let webDomains = selection.webDomainTokens

    store.shield.applications = applications.isEmpty ? nil : applications
    store.shield.webDomains = webDomains.isEmpty ? nil : webDomains

    if categories.isEmpty {
      store.shield.applicationCategories = nil
      store.shield.webDomainCategories = nil
    } else {
      store.shield.applicationCategories = .specific(categories, except: Set())
      store.shield.webDomainCategories = .specific(categories, except: Set())
    }

    // Domain-level only: there is no path filter in ManagedSettings (see TattvaShared).
    let blockedDomains = Set(TattvaShared.blockedShortFormWebDomains.map { WebDomain(domain: $0) })
    store.webContent.blockedByFilter = .specific(blockedDomains)
  }
}
