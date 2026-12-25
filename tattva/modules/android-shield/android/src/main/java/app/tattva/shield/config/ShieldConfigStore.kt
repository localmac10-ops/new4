package app.tattva.shield.config

import android.content.Context
import android.content.Intent
import app.tattva.shield.storage.AtomicTextFile
import java.io.File
import java.io.IOException

/**
 * Cross-process config hand-off.
 *
 * Main process: [update] rewrites one JSON file atomically, then sends a
 * package-scoped broadcast. `:shield` process: [read] on connect and on every
 * broadcast. No `MODE_MULTI_PROCESS`, no SharedPreferences shared across
 * processes. The file lives in `noBackupFilesDir`, so the consent flag is never
 * restored onto another device by Auto Backup.
 */
class ShieldConfigStore(context: Context) {
  private val appContext = context.applicationContext
  private val file = AtomicTextFile(File(ShieldFiles.dir(appContext), "config.json"))

  fun read(): ShieldConfig = ShieldConfig.fromJson(file.read())

  /** Lets the `:shield` process notice a change even if it missed the broadcast. */
  fun lastModified(): Long = file.lastModified()

  /** Main process only. Returns the config that was written. */
  @Throws(IOException::class)
  fun update(transform: (ShieldConfig) -> ShieldConfig): ShieldConfig {
    val updated = synchronized(writeLock) {
      val next = transform(read())
      file.write(next.toJson())
      next
    }
    appContext.sendBroadcast(Intent(ACTION_CONFIG_CHANGED).setPackage(appContext.packageName))
    return updated
  }

  companion object {
    /** Delivered only inside our own package (`setPackage`), to a receiver that is not exported. */
    const val ACTION_CONFIG_CHANGED = "app.tattva.shield.action.CONFIG_CHANGED"
    private val writeLock = Any()
  }
}

/**
 * Proof of life written by the `:shield` process (its only writer) and read by
 * the main process. Wall-clock epoch milliseconds, as `ShieldStatus.lastHeartbeatMs` expects.
 */
class HeartbeatStore(context: Context) {
  private val file = AtomicTextFile(File(ShieldFiles.dir(context.applicationContext), "heartbeat"))

  fun read(): Long? = file.read()?.trim()?.toLongOrNull()

  fun write(epochMs: Long) {
    try {
      file.write(epochMs.toString())
    } catch (_: IOException) {
      // A missed heartbeat is reported as "stalled" by the health check; nothing else to do here.
    }
  }
}

internal object ShieldFiles {
  fun dir(appContext: Context): File = File(appContext.noBackupFilesDir, "tattva_shield")
}
