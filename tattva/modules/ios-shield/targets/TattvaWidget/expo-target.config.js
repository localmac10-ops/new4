const { APP_GROUP_KEY, DEPLOYMENT_TARGET, appGroups } = require("../target-common");

/**
 * WidgetKit extension: Lock Screen + small Home Screen ledger widget with a 1-tap quick log.
 * The folder name is the Xcode target and Swift module name.
 *
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: "widget",
  displayName: "Tattva",
  bundleIdentifier: ".widget",
  deploymentTarget: DEPLOYMENT_TARGET,
  // "WidgetKit", "SwiftUI", "ActivityKit" and "AppIntents" are added by the plugin for this type.
  // No FamilyControls here: the widget only reads and writes the App Group.
  entitlements: {
    [APP_GROUP_KEY]: appGroups(config),
  },
  // Written by the plugin into this folder's Assets.xcassets during prebuild.
  // Values mirror Colors.accentTattva and Colors.bgObsidian in src/core/tokens/Colors.ts.
  colors: {
    $accent: "#F59E0B",
    $widgetBackground: "#0A0A0C",
  },
});
