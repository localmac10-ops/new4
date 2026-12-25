// Standalone JVM build for the pure detection engine. Not part of the app's Gradle build:
// Expo autolinking only reads ../../expo-module.config.json and ../../android/build.gradle.
pluginManagement {
  repositories {
    gradlePluginPortal()
    maven("https://repo1.maven.org/maven2")
  }
}

dependencyResolutionManagement {
  repositories {
    maven("https://repo1.maven.org/maven2")
  }
}

rootProject.name = "tattva-shield-jvm-harness"
