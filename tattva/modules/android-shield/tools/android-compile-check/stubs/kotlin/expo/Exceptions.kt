// STUB. See AppContext.kt.
package expo.modules.kotlin.exception

open class CodedException(
  message: String?,
  cause: Throwable? = null
) : Exception(message, cause) {
  private var providedCode: String? = null

  val code: String
    get() = providedCode ?: "ERR_STUB"

  constructor(code: String?, message: String?, cause: Throwable?) : this(message = message, cause = cause) {
    providedCode = code
  }

  constructor(cause: Throwable) : this(message = cause.localizedMessage, cause = cause)

  constructor() : this(null, null)
}

class Exceptions {
  class ReactContextLost : CodedException(message = "The react context has been lost")
}
