package app.tattva.shield.cloud

import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URLEncoder
import org.json.JSONException
import org.json.JSONObject

/** A Drive REST call answered with a non-2xx status. The body is never included: it could echo request data. */
class DriveHttpException(val status: Int, operation: String) : IOException("Drive $operation failed with HTTP $status")

/**
 * Google Drive `appDataFolder` over plain REST (no Drive SDK).
 *
 * Exactly one logical file with a fixed name. The app-data folder is private to
 * this app's OAuth client and invisible in the user's Drive UI; the only scope
 * ever requested is `drive.appdata`.
 *
 * The blob is opaque here: it is already encrypted by BackupCodec in JS. This
 * class never logs it, never writes it to disk, and never puts it in an
 * exception message.
 *
 * Blocking I/O: call from a background thread.
 */
internal class DriveAppDataClient(
  private val apiBase: String = "https://www.googleapis.com",
  private val connectTimeoutMs: Int = 15_000,
  private val readTimeoutMs: Int = 60_000,
) {
  /**
   * Uploads [bytes] as a new file, then deletes any older copy. A failure in between
   * leaves the previous backup intact, never zero backups.
   */
  @Throws(IOException::class)
  fun upload(accessToken: String, bytes: ByteArray) {
    // Resumable upload (works for any size): 1) create the session, 2) send the bytes.
    val metadata = JSONObject()
      .put("name", FILE_NAME)
      .put("parents", org.json.JSONArray().put(APP_DATA_FOLDER))
      .toString()
      .toByteArray(Charsets.UTF_8)

    val start = open("$apiBase/upload/drive/v3/files?uploadType=resumable&fields=id", "POST", accessToken)
    val sessionUrl: String
    try {
      start.setRequestProperty("Content-Type", "application/json; charset=UTF-8")
      start.setRequestProperty("X-Upload-Content-Type", CONTENT_TYPE)
      start.setRequestProperty("X-Upload-Content-Length", bytes.size.toString())
      writeBody(start, metadata)
      requireSuccess(start, "upload-start")
      sessionUrl = start.getHeaderField("Location") ?: throw IOException("Drive upload session has no Location")
    } finally {
      start.disconnect()
    }

    val put = open(sessionUrl, "PUT", accessToken)
    val newId: String
    try {
      put.setRequestProperty("Content-Type", CONTENT_TYPE)
      writeBody(put, bytes)
      requireSuccess(put, "upload")
      newId = parseId(readText(put)) ?: throw IOException("Drive upload returned no file id")
    } finally {
      put.disconnect()
    }

    for (id in listFileIds(accessToken)) {
      if (id != newId) deleteFile(accessToken, id)
    }
  }

  /** Null when no backup exists. */
  @Throws(IOException::class)
  fun download(accessToken: String): ByteArray? {
    val id = listFileIds(accessToken).firstOrNull() ?: return null
    val connection = open("$apiBase/drive/v3/files/${encode(id)}?alt=media", "GET", accessToken)
    try {
      if (connection.responseCode == HttpURLConnection.HTTP_NOT_FOUND) return null
      requireSuccess(connection, "download")
      return connection.inputStream.use { it.readBytes() }
    } finally {
      connection.disconnect()
    }
  }

  @Throws(IOException::class)
  fun remove(accessToken: String) {
    for (id in listFileIds(accessToken)) deleteFile(accessToken, id)
  }

  /** IDs of every file with our name in the app-data folder, newest first. */
  private fun listFileIds(accessToken: String): List<String> {
    val query = encode("name = '$FILE_NAME' and trashed = false")
    val url = "$apiBase/drive/v3/files?spaces=$APP_DATA_FOLDER&q=$query" +
      "&orderBy=${encode("modifiedTime desc")}&fields=${encode("files(id)")}&pageSize=100"
    val connection = open(url, "GET", accessToken)
    try {
      requireSuccess(connection, "list")
      val files = try {
        JSONObject(readText(connection)).optJSONArray("files")
      } catch (_: JSONException) {
        throw IOException("Drive list returned malformed JSON")
      } ?: return emptyList()
      val ids = ArrayList<String>(files.length())
      for (i in 0 until files.length()) {
        files.optJSONObject(i)?.optString("id")?.takeIf { it.isNotEmpty() }?.let(ids::add)
      }
      return ids
    } finally {
      connection.disconnect()
    }
  }

  private fun deleteFile(accessToken: String, id: String) {
    val connection = open("$apiBase/drive/v3/files/${encode(id)}", "DELETE", accessToken)
    try {
      val status = connection.responseCode
      // Already gone is as good as deleted.
      if (status != HttpURLConnection.HTTP_NOT_FOUND && status !in 200..299) throw DriveHttpException(status, "delete")
    } finally {
      connection.disconnect()
    }
  }

  private fun open(url: String, method: String, accessToken: String): HttpURLConnection {
    val connection = URI(url).toURL().openConnection() as HttpURLConnection
    connection.requestMethod = method
    connection.connectTimeout = connectTimeoutMs
    connection.readTimeout = readTimeoutMs
    connection.useCaches = false
    connection.instanceFollowRedirects = false
    connection.setRequestProperty("Authorization", "Bearer $accessToken")
    connection.setRequestProperty("Accept", "application/json")
    return connection
  }

  private fun writeBody(connection: HttpURLConnection, body: ByteArray) {
    connection.doOutput = true
    connection.setFixedLengthStreamingMode(body.size)
    connection.outputStream.use { it.write(body) }
  }

  private fun requireSuccess(connection: HttpURLConnection, operation: String) {
    val status = connection.responseCode
    if (status !in 200..299) throw DriveHttpException(status, operation)
  }

  private fun readText(connection: HttpURLConnection): String =
    connection.inputStream.use { it.readBytes().toString(Charsets.UTF_8) }

  private fun parseId(json: String): String? = try {
    JSONObject(json).optString("id").takeIf { it.isNotEmpty() }
  } catch (_: JSONException) {
    null
  }

  private fun encode(value: String): String = URLEncoder.encode(value, "UTF-8")

  companion object {
    const val SCOPE_DRIVE_APPDATA = "https://www.googleapis.com/auth/drive.appdata"
    const val FILE_NAME = "tattva-backup-v1.enc"
    private const val APP_DATA_FOLDER = "appDataFolder"
    private const val CONTENT_TYPE = "application/octet-stream"
  }
}
