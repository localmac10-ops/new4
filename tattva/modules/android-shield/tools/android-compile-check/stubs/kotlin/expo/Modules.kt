// STUB. See AppContext.kt.
@file:Suppress("FunctionName", "unused", "UNUSED_PARAMETER")

package expo.modules.kotlin.modules

import android.app.Activity
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.Promise
import expo.modules.kotlin.events.OnActivityResultPayload
import expo.modules.kotlin.functions.AsyncFunctionBuilder
import expo.modules.kotlin.functions.AsyncFunctionComponent

class ModuleDefinitionData

abstract class Module {
  val appContext: AppContext = AppContext()

  abstract fun definition(): ModuleDefinitionData
}

inline fun Module.ModuleDefinition(crossinline block: ModuleDefinitionBuilder.() -> Unit): ModuleDefinitionData {
  ModuleDefinitionBuilder(this).also(block)
  return ModuleDefinitionData()
}

/** Mirrors ObjectDefinitionBuilder: this overload set decides how `AsyncFunction("x") { ... }` resolves. */
open class ObjectDefinitionBuilder {
  @JvmName("AsyncFunctionWithoutArgs")
  inline fun AsyncFunction(
    name: String,
    crossinline body: () -> Any?
  ): AsyncFunctionComponent = AsyncFunctionComponent(name)

  inline fun <reified R> AsyncFunction(
    name: String,
    crossinline body: () -> R
  ): AsyncFunctionComponent = AsyncFunctionComponent(name)

  inline fun <reified R, reified P0> AsyncFunction(
    name: String,
    crossinline body: (p0: P0) -> R
  ): AsyncFunctionComponent = AsyncFunctionComponent(name)

  inline fun <reified R, reified P0, reified P1> AsyncFunction(
    name: String,
    crossinline body: (p0: P0, p1: P1) -> R
  ): AsyncFunctionComponent = AsyncFunctionComponent(name)

  @JvmName("AsyncFunctionWithPromise")
  inline fun <reified R, reified P0> AsyncFunction(
    name: String,
    crossinline body: (p0: P0, p1: Promise) -> R
  ): AsyncFunctionComponent = AsyncFunctionComponent(name)

  fun AsyncFunction(
    name: String
  ) = AsyncFunctionBuilder(name)
}

class ModuleDefinitionBuilder(val module: Module? = null) : ObjectDefinitionBuilder() {
  fun Name(name: String) {}

  inline fun OnDestroy(crossinline body: () -> Unit) {}

  inline fun OnActivityResult(crossinline body: (Activity, OnActivityResultPayload) -> Unit) {}
}
