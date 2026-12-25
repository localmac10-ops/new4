// STUB. See AppContext.kt.
@file:Suppress("FunctionName", "unused", "UNUSED_PARAMETER")

package expo.modules.kotlin.functions

open class BaseAsyncFunctionComponent(val name: String)

class AsyncFunctionComponent(name: String) : BaseAsyncFunctionComponent(name)

class SuspendFunctionComponent(name: String) : BaseAsyncFunctionComponent(name)

class AsyncFunctionBuilder(@PublishedApi internal val name: String) {
  inline fun <reified R> SuspendBody(crossinline block: suspend () -> R): BaseAsyncFunctionComponent =
    SuspendFunctionComponent(name)

  inline fun <reified R, reified P0> SuspendBody(crossinline block: suspend (p0: P0) -> R): SuspendFunctionComponent =
    SuspendFunctionComponent(name)

  inline fun <reified R, reified P0, reified P1> SuspendBody(crossinline block: suspend (p0: P0, p1: P1) -> R): SuspendFunctionComponent =
    SuspendFunctionComponent(name)
}

inline infix fun <reified R> AsyncFunctionBuilder.Coroutine(crossinline block: suspend () -> R) = SuspendBody(block)
inline infix fun <reified R, reified P0> AsyncFunctionBuilder.Coroutine(crossinline block: suspend (P0) -> R) = SuspendBody(block)
inline infix fun <reified R, reified P0, reified P1> AsyncFunctionBuilder.Coroutine(crossinline block: suspend (P0, P1) -> R) = SuspendBody(block)
