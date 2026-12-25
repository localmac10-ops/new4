# Local Expo module, autolinked from `modules/ios-shield` (see expo-module.config.json).
#
# This podspec sits at the module root, not in `ios/`, on purpose: CocoaPods can only compile
# files below the podspec's own directory, and the pod has to compile the sources it shares with
# the extension targets (`targets/_shared` and the shield applier). Keeping one copy of those
# files is what makes the App Group id and the UserDefaults keys a single source of truth.
Pod::Spec.new do |s|
  s.name           = 'TattvaShield'
  s.version        = '1.0.0'
  s.summary        = 'Tattva iOS native modules: Shield, device capabilities, widget bridge, CloudKit backup.'
  s.description    = 'Expo modules TattvaShield, TattvaDevice, TattvaWidget and TattvaCloudBackup for the Tattva app.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '17.0'
  }
  # Same language mode Expo's own module pods declare.
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # System frameworks only. No third-party pods.
  s.frameworks = 'FamilyControls', 'ManagedSettings', 'DeviceActivity', 'WidgetKit', 'CloudKit', 'SwiftUI'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = [
    'ios/**/*.{h,m,mm,swift}',
    'targets/_shared/**/*.swift',
    'targets/TattvaActivityMonitor/TattvaShieldApplier.swift',
  ]
end
