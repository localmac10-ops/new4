#!/usr/bin/env bash
# Best-effort compile check of the WHOLE module (Android-dependent Kotlin included) without
# the Android SDK, the Android Gradle Plugin, or any Google Maven artifact.
#
#   tools/android-compile-check/run.sh /path/to/android-all-14-robolectric-10818077.jar [output-dir]
#
# The jar is org.robolectric:android-all (API 34) from Maven Central: the real framework
# classes, used here only as a compile classpath.
#
# What is REAL on the classpath: android.* (API 34), kotlin-stdlib, kotlinx-coroutines-core.
# What is a HAND-WRITTEN STUB (see stubs/): androidx.work, play-services (Identity,
# GoogleApiAvailability, Task), the expo-modules-core surface the modules call, and a
# generated R class. A green run therefore means "the Kotlin is well-typed against API 34
# and against those stub signatures". It is NOT a substitute for `./gradlew
# :app:assembleDebug`, runs no lint, no manifest merge, no resource compilation (aapt2).
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODULE="$(cd "$HERE/../.." && pwd)"
ANDROID_JAR="${1:-${ANDROID_ALL_JAR:-}}"
OUT="${2:-${TMPDIR:-/tmp}/tattva-shield-android-compile-check}"
GRADLE_HOME="${GRADLE_HOME:-/opt/gradle}"
LIB="$GRADLE_HOME/lib"

[ -f "$ANDROID_JAR" ] || { echo "usage: run.sh <android-all jar> [output-dir]" >&2; exit 2; }

jar_of() { find "$LIB" -name "$1" | sort | head -n 1; }
STDLIB="$(jar_of 'kotlin-stdlib-[0-9]*.jar')"
COROUTINES="$(jar_of 'kotlinx-coroutines-core-jvm-*.jar')"
[ -n "$STDLIB" ] && [ -n "$COROUTINES" ] || { echo "Kotlin jars not found under $LIB (set GRADLE_HOME)." >&2; exit 2; }
COMPILER_CP="$(find "$LIB" -maxdepth 1 \( -name 'kotlin-*.jar' -o -name 'kotlinx-*.jar' -o -name 'trove4j-*.jar' -o -name 'annotations-*.jar' \) | sort | tr '\n' ':')"
kotlinc() { java -cp "$COMPILER_CP" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -jvm-target 17 "$@"; }

rm -rf "$OUT"
mkdir -p "$OUT/gen/app/tattva/shield" "$OUT/stubs" "$OUT/main" "$OUT/smoke"

# --- 1. A stand-in for the R class aapt2 would generate, built from the real resource files.
RES="$MODULE/android/src/main/res"
R="$OUT/gen/app/tattva/shield/R.java"
names_in() { sed -n "s/.*<$2 name=\"\([A-Za-z0-9_]*\)\".*/\1/p" "$1"; }
files_in() { find "$RES/$1" -type f -name '*.xml' -exec basename {} .xml \; | sort; }
emit() { # class name, then entry names on stdin
  printf '  public static final class %s {\n' "$1"
  local n=0
  while IFS= read -r entry; do
    [ -n "$entry" ] || continue
    n=$((n + 1))
    printf '    public static final int %s = %d;\n' "$entry" "$n"
  done
  printf '  }\n'
}
{
  printf 'package app.tattva.shield;\n\n/** GENERATED stand-in for the aapt2 R class. */\npublic final class R {\n'
  names_in "$RES/values/strings.xml" string | emit string
  names_in "$RES/values/colors.xml" color | emit color
  names_in "$RES/values/styles.xml" style | emit style
  files_in drawable | emit drawable
  files_in layout | emit layout
  files_in xml | emit xml
  grep -rho '@+id/[A-Za-z0-9_]*' "$RES/layout" | sed 's|@+id/||' | sort -u | emit id
  printf '}\n'
} > "$R"

echo "[1/4] javac: generated R + Java stubs (androidx.work, play-services)"
find "$HERE/stubs/java" "$OUT/gen" -name '*.java' > "$OUT/java-sources.txt"
javac -nowarn -proc:none --release 17 -cp "$ANDROID_JAR" -d "$OUT/stubs" @"$OUT/java-sources.txt"

echo "[2/4] kotlinc: expo-modules-core stubs"
kotlinc -nowarn -cp "$STDLIB:$ANDROID_JAR" -d "$OUT/stubs" "$HERE/stubs/kotlin"

echo "[3/4] kotlinc: every source file of the module"
kotlinc -cp "$STDLIB:$COROUTINES:$ANDROID_JAR:$OUT/stubs" -d "$OUT/main" "$MODULE/android/src/main/java"
echo "      compiled $(find "$MODULE/android/src/main/java" -name '*.kt' | wc -l | tr -d ' ') Kotlin files -> $(find "$OUT/main" -name '*.class' | wc -l | tr -d ' ') classes"

echo "[4/4] JSON codec smoke test on the JVM"
kotlinc -nowarn -cp "$STDLIB:$ANDROID_JAR:$OUT/main" -d "$OUT/smoke" "$HERE/smoke"
java -cp "$STDLIB:$OUT/main:$OUT/smoke:$ANDROID_JAR" app.tattva.shield.smoke.CodecSmokeKt

echo "COMPILE CHECK OK"
