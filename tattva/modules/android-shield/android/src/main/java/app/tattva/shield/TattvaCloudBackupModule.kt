package app.tattva.shield

import android.app.Activity
import android.content.Context
import android.content.Intent
import app.tattva.shield.cloud.DriveAppDataClient
import app.tattva.shield.cloud.DriveHttpException
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.Scope
import com.google.android.gms.tasks.Task
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.util.Base64
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

/**
 * JS name `TattvaCloudBackup`. Implements `CloudBackupNativeModule`: one opaque,
 * already-encrypted blob in the user's Google Drive `appDataFolder` (PDR 8).
 *
 * - Only scope ever requested: `https://www.googleapis.com/auth/drive.appdata`.
 * - Access token from Google Identity Services `AuthorizationClient`; Drive is
 *   called over REST by [DriveAppDataClient]. No Drive SDK, no server of ours.
 * - The blob and the token are never logged and never appear in error messages.
 */
class TattvaCloudBackupModule : Module() {
  private val client = DriveAppDataClient()
  private val operations = Mutex()
  private var pendingConsent: CompletableDeferred<ConsentResult>? = null

  private class ConsentResult(val resultCode: Int, val data: Intent?)

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TattvaCloudBackup")

    AsyncFunction("isAvailable") {
      GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS
    }

    AsyncFunction("upload") Coroutine { base64Blob: String ->
      val bytes = try {
        Base64.getDecoder().decode(base64Blob)
      } catch (_: IllegalArgumentException) {
        throw CodedException("E_INVALID_BLOB", "The backup blob is not valid base64.", null)
      }
      withDrive { token -> client.upload(token, bytes) }
    }

    AsyncFunction("download") Coroutine { ->
      val bytes = withDrive { token -> client.download(token) }
      bytes?.let { Base64.getEncoder().encodeToString(it) }
    }

    AsyncFunction("remove") Coroutine { ->
      withDrive { token -> client.remove(token) }
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode == REQUEST_CONSENT) {
        pendingConsent?.complete(ConsentResult(payload.resultCode, payload.data))
        pendingConsent = null
      }
    }

    OnDestroy {
      pendingConsent?.cancel()
      pendingConsent = null
    }
  }

  /** Serialises Drive operations, fetches a token, and retries once if Drive says the token expired. */
  private suspend fun <T> withDrive(call: (String) -> T): T = operations.withLock {
    try {
      try {
        runWithToken(call)
      } catch (e: DriveHttpException) {
        if (e.status != 401) throw e
        runWithToken(call)
      }
    } catch (e: DriveHttpException) {
      throw if (e.status == 401) {
        CodedException("E_AUTH_FAILED", "Google rejected the Drive access token.", null)
      } else {
        CodedException("E_DRIVE_HTTP", "Google Drive answered with HTTP ${e.status}.", null)
      }
    } catch (_: IOException) {
      // Message kept generic on purpose: nothing about the request or its body leaves this module.
      throw CodedException("E_NETWORK", "Google Drive could not be reached.", null)
    }
  }

  private suspend fun <T> runWithToken(call: (String) -> T): T {
    val token = accessToken()
    return withContext(Dispatchers.IO) { call(token) }
  }

  /**
   * Asks Google Identity Services for a `drive.appdata` access token. The first time,
   * Google returns a consent screen to show instead of a token.
   */
  private suspend fun accessToken(): String {
    val activity = appContext.currentActivity
      ?: throw CodedException("E_NO_ACTIVITY", "Google sign-in needs the app to be in the foreground.", null)
    val request = AuthorizationRequest.builder()
      .setRequestedScopes(listOf(Scope(DriveAppDataClient.SCOPE_DRIVE_APPDATA)))
      .build()
    val authorizationClient = Identity.getAuthorizationClient(activity)

    val result: AuthorizationResult = try {
      authorizationClient.authorize(request).await()
    } catch (e: ApiException) {
      throw CodedException("E_AUTH_FAILED", "Google authorization failed (status ${e.statusCode}).", null)
    }

    val granted = if (result.hasResolution()) {
      val pendingIntent = result.pendingIntent
        ?: throw CodedException("E_AUTH_FAILED", "Google returned no consent screen.", null)
      val consent = showConsent(activity) {
        activity.startIntentSenderForResult(pendingIntent.intentSender, REQUEST_CONSENT, null, 0, 0, 0)
      }
      if (consent.resultCode != Activity.RESULT_OK) {
        throw CodedException("E_AUTH_CANCELLED", "Google Drive access was not granted.", null)
      }
      try {
        authorizationClient.getAuthorizationResultFromIntent(consent.data)
      } catch (e: ApiException) {
        throw CodedException("E_AUTH_FAILED", "Google authorization failed (status ${e.statusCode}).", null)
      }
    } else {
      result
    }
    return granted.accessToken
      ?: throw CodedException("E_AUTH_FAILED", "Google returned no access token.", null)
  }

  private suspend fun showConsent(activity: Activity, launch: () -> Unit): ConsentResult {
    val deferred = CompletableDeferred<ConsentResult>()
    withContext(Dispatchers.Main) {
      pendingConsent?.cancel()
      pendingConsent = deferred
      try {
        launch()
      } catch (e: Exception) {
        pendingConsent = null
        throw CodedException("E_AUTH_FAILED", "The Google consent screen could not be opened.", null)
      }
    }
    return deferred.await()
  }

  private suspend fun <T> Task<T>.await(): T = suspendCancellableCoroutine { continuation ->
    addOnSuccessListener { value -> continuation.resume(value) }
    addOnFailureListener { error -> continuation.resumeWithException(error) }
    addOnCanceledListener { continuation.cancel() }
  }

  private companion object {
    const val REQUEST_CONSENT = 0x7A77
  }
}
