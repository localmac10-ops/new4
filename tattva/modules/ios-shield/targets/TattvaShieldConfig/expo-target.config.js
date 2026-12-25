const { APP_GROUP_KEY, DEPLOYMENT_TARGET, appGroups } = require("../target-common");

/**
 * ShieldConfiguration extension: the dark obsidian block screen.
 * The folder name is the Xcode target and Swift module name.
 *
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: "shield-config",
  displayName: "Tattva Shield",
  bundleIdentifier: ".shieldconfig",
  deploymentTarget: DEPLOYMENT_TARGET,
  // "ManagedSettings" and "ManagedSettingsUI" are added by the plugin for this type.
  entitlements: {
    "com.apple.developer.family-controls": true,
    [APP_GROUP_KEY]: appGroups(config),
  },
});
