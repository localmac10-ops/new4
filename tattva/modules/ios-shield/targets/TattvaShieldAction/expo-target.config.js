const { APP_GROUP_KEY, DEPLOYMENT_TARGET, appGroups } = require("../target-common");

/**
 * ShieldAction extension: handles taps on the shield's buttons.
 * The folder name is the Xcode target and Swift module name.
 *
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: "shield-action",
  displayName: "Tattva Shield Action",
  bundleIdentifier: ".shieldaction",
  deploymentTarget: DEPLOYMENT_TARGET,
  // "ManagedSettings" is added by the plugin for this type.
  frameworks: ["UserNotifications"],
  entitlements: {
    "com.apple.developer.family-controls": true,
    [APP_GROUP_KEY]: appGroups(config),
  },
});
