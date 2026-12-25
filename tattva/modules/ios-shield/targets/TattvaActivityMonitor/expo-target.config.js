const { APP_GROUP_KEY, DEPLOYMENT_TARGET, appGroups } = require("../target-common");

/**
 * DeviceActivityMonitor extension: Shield heartbeat + re-applies shields.
 * The folder name is the Xcode target and Swift module name.
 *
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: "device-activity-monitor",
  displayName: "Tattva Shield Monitor",
  // A leading dot appends to ios.bundleIdentifier, so the placeholder bundle id is never restated.
  bundleIdentifier: ".activitymonitor",
  deploymentTarget: DEPLOYMENT_TARGET,
  // "DeviceActivity" is added by the plugin for this type.
  frameworks: ["ManagedSettings", "FamilyControls"],
  entitlements: {
    "com.apple.developer.family-controls": true,
    [APP_GROUP_KEY]: appGroups(config),
  },
});
