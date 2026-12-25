/**
 * Shared by every `expo-target.config.js` in this folder. Plain CommonJS: @bacons/apple-targets
 * loads target configs with `require`, so no ESM or TypeScript here.
 *
 * This file sits directly in the targets root, which the plugin does not treat as a target (it only
 * looks for `<root>/<dir>/expo-target.config.js`) and Xcode does not link (only target folders and
 * `_shared/` are).
 */

const APP_GROUP_KEY = "com.apple.security.application-groups";

/** Matches `ios.deploymentTarget` in app.config.ts (expo-build-properties). */
const DEPLOYMENT_TARGET = "17.0";

/**
 * The App Groups of the main app, read from the Expo config so targets never restate the literal.
 *
 * The Swift side (`_shared/TattvaShared.swift`) derives the group at runtime as
 * `group.<host bundle id>`. That only works while app.config.ts keeps the same rule, so prebuild
 * stops here if the first group no longer follows it.
 */
function appGroups(config) {
  const bundleIdentifier = config && config.ios && config.ios.bundleIdentifier;
  const entitlements = (config && config.ios && config.ios.entitlements) || {};
  const groups = entitlements[APP_GROUP_KEY];

  if (!Array.isArray(groups) || groups.length === 0) {
    throw new Error(
      `[ios-shield] ios.entitlements["${APP_GROUP_KEY}"] is missing in the Expo config. ` +
        "The Shield extensions and the widget share data with the app through it."
    );
  }

  const expected = `group.${bundleIdentifier}`;
  if (groups[0] !== expected) {
    throw new Error(
      `[ios-shield] The first App Group is "${groups[0]}" but the native code expects "${expected}". ` +
        "Either restore `group.<ios.bundleIdentifier>` in app.config.ts or change " +
        "`appGroupIdentifier` in modules/ios-shield/targets/_shared/TattvaShared.swift to match."
    );
  }

  return groups;
}

module.exports = { APP_GROUP_KEY, DEPLOYMENT_TARGET, appGroups };
