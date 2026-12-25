package app.tattva.shield.storage

import java.io.File
import java.io.FileOutputStream
import java.io.IOException

/**
 * A small text file that another process may read at any moment.
 *
 * Writes go to a temp file in the same directory, are fsynced, then renamed over
 * the target. `rename` within one directory is atomic, so a reader sees either the
 * old content or the new content, never a half-written file. This is what makes
 * the main-process -> `:shield` process config hand-off safe without
 * `MODE_MULTI_PROCESS` SharedPreferences.
 *
 * Each file has exactly one writing process (config: main, heartbeat: `:shield`),
 * so no cross-process write lock is needed here. Pure `java.io`: unit-tested on the JVM.
 */
class AtomicTextFile(private val file: File) {
  private val lock = Any()

  /** Null when the file does not exist or cannot be read. */
  fun read(): String? = try {
    if (file.isFile) file.readText(Charsets.UTF_8) else null
  } catch (_: IOException) {
    null
  }

  @Throws(IOException::class)
  fun write(content: String) {
    synchronized(lock) {
      val dir = file.parentFile ?: throw IOException("No parent directory for $file")
      if (!dir.isDirectory && !dir.mkdirs() && !dir.isDirectory) throw IOException("Cannot create $dir")
      val temp = File(dir, file.name + ".tmp")
      FileOutputStream(temp).use { out ->
        out.write(content.toByteArray(Charsets.UTF_8))
        out.flush()
        out.fd.sync()
      }
      if (!temp.renameTo(file)) {
        temp.delete()
        throw IOException("Cannot replace $file")
      }
    }
  }

  fun delete() {
    synchronized(lock) { file.delete() }
  }

  /** 0 when the file does not exist. Lets a reader skip re-parsing an unchanged file. */
  fun lastModified(): Long = file.lastModified()
}
