#!/usr/bin/env bash
# Runs the pure-engine JUnit tests with no dependency resolution at all.
#
# It uses the Kotlin compiler, kotlin-stdlib, JUnit 4 and Hamcrest jars that ship inside a
# Gradle distribution (GRADLE_HOME/lib), so it works when Maven Central is unreachable or
# rate-limited. `gradle test` in this folder (build.gradle.kts) is the normal route; this
# script compiles exactly the same source sets.
#
#   tools/jvm-harness/run-offline.sh [output-dir]
#
# Only the `engine` and `storage` packages are compiled, with no Android jar on the
# classpath: an accidental `android.*` import in them fails this build.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODULE="$(cd "$HERE/../.." && pwd)"
GRADLE_HOME="${GRADLE_HOME:-/opt/gradle}"
OUT="${1:-${TMPDIR:-/tmp}/tattva-shield-jvm-harness}"
LIB="$GRADLE_HOME/lib"

jar_of() { find "$LIB" -name "$1" | sort | head -n 1; }
STDLIB="$(jar_of 'kotlin-stdlib-[0-9]*.jar')"
JUNIT="$(jar_of 'junit-4*.jar')"
HAMCREST="$(jar_of 'hamcrest-core-*.jar')"
for required in "$STDLIB" "$JUNIT" "$HAMCREST" "$(jar_of 'kotlin-compiler-embeddable-*.jar')"; do
  [ -n "$required" ] || { echo "A required jar was not found under $LIB (set GRADLE_HOME)." >&2; exit 2; }
done
COMPILER_CP="$(find "$LIB" -maxdepth 1 \( -name 'kotlin-*.jar' -o -name 'kotlinx-*.jar' -o -name 'trove4j-*.jar' -o -name 'annotations-*.jar' \) | sort | tr '\n' ':')"
kotlinc() { java -cp "$COMPILER_CP" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -nowarn -jvm-target 17 "$@"; }

SRC="$MODULE/android/src/main/java/app/tattva/shield"
rm -rf "$OUT/main" "$OUT/test"
mkdir -p "$OUT/main" "$OUT/test"

echo "Compiling engine + storage (no Android classpath)"
kotlinc -cp "$STDLIB" -d "$OUT/main" "$SRC/engine" "$SRC/storage"

echo "Compiling tests"
kotlinc -cp "$STDLIB:$OUT/main:$JUNIT:$HAMCREST" -d "$OUT/test" "$MODULE/android/src/test/java"

TESTS="$(cd "$OUT/test" && find . -name '*Test.class' | sed -e 's|^\./||' -e 's|\.class$||' -e 's|/|.|g' | sort | tr '\n' ' ')"
echo "Running: $TESTS"
# shellcheck disable=SC2086
java -cp "$STDLIB:$OUT/main:$OUT/test:$JUNIT:$HAMCREST" org.junit.runner.JUnitCore $TESTS
