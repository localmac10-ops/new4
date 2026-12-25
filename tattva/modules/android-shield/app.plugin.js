/**
 * Expo config plugin for the Tattva Android module.
 *
 * Add to `plugins` in app.config.ts:
 *   "./modules/android-shield/app.plugin.js"
 *
 * What it does, and why it cannot live in the library itself:
 *
 * Android calls `Application.onCreate()` in EVERY process of the app, including
 * `:shield` (the accessibility service) and `:widget`. The generated
 * `MainApplication.onCreate()` loads React Native there (SoLoader, Hermes, Expo
 * lifecycle listeners). PDR 7.2 requires the blocker to run without React Native,
 * so this plugin makes `onCreate()` and `onConfigurationChanged()` return early in
 * those two processes. Nothing else in the app is changed: permissions, services
 * and the widget come from the library manifest and are merged by Gradle.
 *
 * It also sets `android.r8.strictFullModeForKeepRules=false`. AGP 9 stopped keeping
 * default constructors for keep rules that do not name them, and WorkManager 2.10
 * (its Room database and InputMerger) still ships such rules. Without this the
 * release build crashes at launch with NoSuchMethodException on WorkDatabase_Impl.
 *
 * With `EXPO_PUBLIC_TATTVA_NO_BLOCKER=1` it also removes the accessibility service, for a test
 * build that can be installed from a phone's Downloads folder. Play Protect blocks that install
 * for any app that declares one.
 *
 * The edit is anchored on `super.onCreate()` / `super.onConfigurationChanged(...)`
 * and is idempotent. If an anchor is missing (a future template change) the
 * prebuild fails loudly instead of silently shipping React Native in `:shield`.
 */
const {
  withAndroidManifest,
  withGradleProperties,
  withMainApplication,
  createRunOncePlugin,
} = require('expo/config-plugins');

const TAG = 'tattva-android-shield';
const GUARD_CALL = 'app.tattva.shield.ShieldProcess.isAuxiliaryProcess()';

/**
 * @param {string} source MainApplication source
 * @param {'kt' | 'java'} language
 * @returns {string}
 */
function addAuxiliaryProcessGuards(source, language) {
  if (source.includes(GUARD_CALL)) return source;
  const end = language === 'java' ? ';' : '';
  const guard = (indent) =>
    `${indent}// @generated ${TAG}: the :shield and :widget processes never load React Native.\n` +
    `${indent}if (${GUARD_CALL}) return${end}\n`;

  const onCreate = /^([ \t]*)super\.onCreate\(\)[ \t]*;?[ \t]*\r?\n/m;
  if (!onCreate.test(source)) {
    throw new Error(
      `[${TAG}] Could not find "super.onCreate()" in MainApplication. ` +
        'Add the auxiliary-process guard by hand; see modules/android-shield/README.md.'
    );
  }
  let result = source.replace(onCreate, (line, indent) => `${line}${guard(indent)}`);

  // Optional: older/newer templates may not override onConfigurationChanged at all.
  const onConfigurationChanged = /^([ \t]*)super\.onConfigurationChanged\([^)]*\)[ \t]*;?[ \t]*\r?\n/m;
  result = result.replace(onConfigurationChanged, (line, indent) => `${line}${guard(indent)}`);
  return result;
}

const ACCESSIBILITY_SERVICE = 'app.tattva.shield.service.TattvaAccessibilityService';

/** Adds or takes away the manifest line that removes the library's accessibility service. */
function setAccessibilityServiceRemoved(manifest, removed) {
  const application = manifest.application[0];
  const others = (application.service ?? []).filter((s) => s.$['android:name'] !== ACCESSIBILITY_SERVICE);
  if (removed) {
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    others.push({ $: { 'android:name': ACCESSIBILITY_SERVICE, 'tools:node': 'remove' } });
  }
  application.service = others;
}

const R8_KEEP_RULES = 'android.r8.strictFullModeForKeepRules';

const withTattvaAndroidShield = (config) => {
  const guarded = withMainApplication(config, (mod) => {
    mod.modResults.contents = addAuxiliaryProcessGuards(mod.modResults.contents, mod.modResults.language);
    return mod;
  });
  const manifested = withAndroidManifest(guarded, (mod) => {
    setAccessibilityServiceRemoved(mod.modResults.manifest, process.env.EXPO_PUBLIC_TATTVA_NO_BLOCKER === '1');
    return mod;
  });
  return withGradleProperties(manifested, (mod) => {
    mod.modResults = mod.modResults.filter((item) => item.type !== 'property' || item.key !== R8_KEEP_RULES);
    mod.modResults.push({ type: 'property', key: R8_KEEP_RULES, value: 'false' });
    return mod;
  });
};

module.exports = createRunOncePlugin(withTattvaAndroidShield, TAG, '1.0.0');
module.exports.addAuxiliaryProcessGuards = addAuxiliaryProcessGuards;
