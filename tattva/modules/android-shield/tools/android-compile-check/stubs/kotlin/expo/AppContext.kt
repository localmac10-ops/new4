// STUBS written by hand for tools/android-compile-check. NOT expo-modules-core.
//
// Only the declarations the Tattva modules call are here. Every signature was copied from
// node_modules/expo-modules-core/android/src/main/java/expo/modules/kotlin (58.2.x); the
// bodies are empty. Compiling against these proves the module code is well-typed against
// THESE signatures. It does not prove the real library behaves as assumed at runtime.
@file:Suppress("unused")

package expo.modules.kotlin

import android.app.Activity
import android.content.Context

class AppContext {
  val reactContext: Context? = null
  val currentActivity: Activity? = null
}

interface Promise
