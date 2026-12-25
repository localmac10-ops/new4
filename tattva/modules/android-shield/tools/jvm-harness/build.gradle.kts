import org.gradle.api.tasks.testing.logging.TestExceptionFormat

// Compiles ONLY the packages that must stay free of `android.*` (engine, storage) and runs
// their JUnit tests on a plain JVM. There is no Android jar on this classpath, so an
// accidental android import in those packages fails this build.
//
//   gradle -p modules/android-shield/tools/jvm-harness test
//
// The same tests also run under the Android Gradle Plugin (`:tattva-android-shield:testDebugUnitTest`).
plugins {
  kotlin("jvm") version "2.0.21"
}

val shieldMain = "../../android/src/main/java/app/tattva/shield"

sourceSets {
  main {
    kotlin.setSrcDirs(listOf("$shieldMain/engine", "$shieldMain/storage"))
  }
  test {
    kotlin.setSrcDirs(listOf("../../android/src/test/java"))
  }
}

// Keep build output out of the module folder when asked to (-PharnessBuildDir=/some/dir).
providers.gradleProperty("harnessBuildDir").orNull?.let { layout.buildDirectory.set(file(it)) }

dependencies {
  testImplementation("junit:junit:4.13.2")
}

tasks.test {
  useJUnit()
  testLogging {
    events("failed", "skipped")
    exceptionFormat = TestExceptionFormat.FULL
    showStandardStreams = true
  }
  afterSuite(KotlinClosure2<TestDescriptor, TestResult, Unit>({ desc, result ->
    if (desc.parent == null) {
      println("RESULT: ${result.resultType} (${result.testCount} tests, ${result.successfulTestCount} passed, ${result.failedTestCount} failed, ${result.skippedTestCount} skipped)")
    }
  }))
}
