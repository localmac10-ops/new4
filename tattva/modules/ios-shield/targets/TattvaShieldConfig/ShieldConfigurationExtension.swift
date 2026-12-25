import ManagedSettings
import ManagedSettingsUI
import UIKit

/// The block screen iOS draws over a shielded app or website: dark obsidian, with the copy the app
/// stored in the App Group (`TattvaShield.setOverlayContext`).
///
/// The class name is fixed by `NSExtensionPrincipalClass` in Info.plist.
class ShieldConfigurationExtension: ShieldConfigurationDataSource {
  override func configuration(shielding application: Application) -> ShieldConfiguration {
    return makeConfiguration()
  }

  override func configuration(
    shielding application: Application,
    in category: ActivityCategory
  ) -> ShieldConfiguration {
    return makeConfiguration()
  }

  override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration {
    return makeConfiguration()
  }

  override func configuration(
    shielding webDomain: WebDomain,
    in category: ActivityCategory
  ) -> ShieldConfiguration {
    return makeConfiguration()
  }

  private func makeConfiguration() -> ShieldConfiguration {
    let copy = TattvaAppGroupStore.overlayCopy() ?? TattvaOverlayCopy.fallback

    // Colors.bgObsidian, textPrimary, textSecondary, accentTattva, textOnAccent (src/core/tokens/Colors.ts).
    let obsidian = UIColor(red: 10 / 255, green: 10 / 255, blue: 12 / 255, alpha: 1)
    let textSecondary = UIColor(red: 161 / 255, green: 161 / 255, blue: 170 / 255, alpha: 1)
    let accent = UIColor(red: 245 / 255, green: 158 / 255, blue: 11 / 255, alpha: 1)

    return ShieldConfiguration(
      backgroundBlurStyle: .dark,
      backgroundColor: obsidian,
      icon: nil,
      title: ShieldConfiguration.Label(text: copy.title, color: .white),
      subtitle: ShieldConfiguration.Label(text: copy.body, color: textSecondary),
      primaryButtonLabel: ShieldConfiguration.Label(text: copy.primaryButton, color: obsidian),
      primaryButtonBackgroundColor: accent,
      secondaryButtonLabel: nil
    )
  }
}
