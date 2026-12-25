package app.tattva.shield.storage

import java.io.File
import java.io.IOException
import java.io.RandomAccessFile
import java.net.URLDecoder
import java.net.URLEncoder

/** One widget quick-log tap waiting for the app to pick it up. */
data class PendingLog(val habitId: String, val timestampMs: Long)

/**
 * Append-only queue of widget taps, drained by the app.
 *
 * The widget receiver runs in the `:widget` process and the module drains from the
 * main process, so both sides take an exclusive OS file lock (`FileChannel.lock`)
 * for the whole read-modify-write. One line per tap: `<timestampMs> <urlencoded habitId>`.
 * Pure `java.io`/`java.nio`: unit-tested on the JVM.
 */
class PendingLogFile(private val file: File, private val maxEntries: Int = 500) {
  @Throws(IOException::class)
  fun append(log: PendingLog) {
    withLockedFile { raf ->
      val existing = readLines(raf)
      // Bounded: if the app never drains (uninstalled JS bundle, crash loop), keep the newest taps.
      val kept = if (existing.size >= maxEntries) existing.takeLast(maxEntries - 1) else existing
      writeLines(raf, kept + encode(log))
    }
  }

  /** Returns every pending tap, oldest first, and clears the queue. */
  @Throws(IOException::class)
  fun drain(): List<PendingLog> = withLockedFile { raf ->
    val logs = readLines(raf).mapNotNull(::decode)
    writeLines(raf, emptyList())
    logs
  }

  /** Number of pending taps without clearing them. */
  fun count(): Int = try {
    withLockedFile { raf -> readLines(raf).count { decode(it) != null } }
  } catch (_: IOException) {
    0
  }

  private fun <T> withLockedFile(block: (RandomAccessFile) -> T): T {
    val dir = file.parentFile ?: throw IOException("No parent directory for $file")
    if (!dir.isDirectory && !dir.mkdirs() && !dir.isDirectory) throw IOException("Cannot create $dir")
    synchronized(processLock) {
      RandomAccessFile(file, "rw").use { raf ->
        val lock = raf.channel.lock()
        try {
          return block(raf)
        } finally {
          lock.release()
        }
      }
    }
  }

  private fun readLines(raf: RandomAccessFile): List<String> {
    val length = raf.length()
    if (length == 0L) return emptyList()
    if (length > MAX_FILE_BYTES) return emptyList()
    val bytes = ByteArray(length.toInt())
    raf.seek(0)
    raf.readFully(bytes)
    return String(bytes, Charsets.UTF_8).split('\n').filter { it.isNotBlank() }
  }

  private fun writeLines(raf: RandomAccessFile, lines: List<String>) {
    val bytes = lines.joinToString(separator = "") { it + "\n" }.toByteArray(Charsets.UTF_8)
    raf.seek(0)
    raf.write(bytes)
    raf.setLength(bytes.size.toLong())
    raf.fd.sync()
  }

  private fun encode(log: PendingLog): String =
    log.timestampMs.toString() + " " + URLEncoder.encode(log.habitId, "UTF-8")

  private fun decode(line: String): PendingLog? {
    val space = line.indexOf(' ')
    if (space <= 0 || space == line.length - 1) return null
    val timestamp = line.substring(0, space).toLongOrNull() ?: return null
    val habitId = try {
      URLDecoder.decode(line.substring(space + 1), "UTF-8")
    } catch (_: IllegalArgumentException) {
      return null
    }
    if (habitId.isEmpty()) return null
    return PendingLog(habitId, timestamp)
  }

  private companion object {
    /** `FileChannel.lock` excludes other processes, not other threads of this one. */
    val processLock = Any()
    const val MAX_FILE_BYTES = 1_000_000L
  }
}
