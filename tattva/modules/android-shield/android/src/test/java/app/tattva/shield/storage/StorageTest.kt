package app.tattva.shield.storage

import java.io.File
import java.nio.file.Files
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

class StorageTest {
  private lateinit var dir: File

  @Before
  fun setUp() {
    dir = Files.createTempDirectory("tattva-shield-test").toFile()
  }

  @After
  fun tearDown() {
    dir.deleteRecursively()
  }

  @Test
  fun atomicFileRoundTrip() {
    val file = AtomicTextFile(File(dir, "nested/config.json"))
    assertNull(file.read())
    assertEquals(0L, file.lastModified())
    file.write("""{"a":1}""")
    assertEquals("""{"a":1}""", file.read())
    file.write("त\n\u0000second")
    assertEquals("त\n\u0000second", file.read())
    assertTrue(file.lastModified() > 0)
  }

  @Test
  fun atomicFileLeavesNoTempFileBehind() {
    val target = File(dir, "config.json")
    AtomicTextFile(target).write("x")
    assertEquals(listOf("config.json"), dir.list()!!.toList())
  }

  @Test
  fun atomicFileDelete() {
    val file = AtomicTextFile(File(dir, "config.json"))
    file.write("x")
    file.delete()
    assertNull(file.read())
  }

  @Test
  fun pendingLogsDrainInOrderAndClear() {
    val queue = PendingLogFile(File(dir, "widget/pending.log"))
    assertTrue(queue.drain().isEmpty())
    queue.append(PendingLog("walk", 100))
    queue.append(PendingLog("water", 200))
    assertEquals(2, queue.count())
    assertEquals(listOf(PendingLog("walk", 100), PendingLog("water", 200)), queue.drain())
    assertEquals(0, queue.count())
    assertTrue(queue.drain().isEmpty())
    queue.append(PendingLog("walk", 300))
    assertEquals(listOf(PendingLog("walk", 300)), queue.drain())
  }

  @Test
  fun pendingLogsKeepAwkwardHabitIds() {
    val queue = PendingLogFile(File(dir, "pending.log"))
    val ids = listOf("id with spaces", "line\nbreak", "tab\tbed", "उपवास", "a+b%20c", "🙂")
    ids.forEachIndexed { index, id -> queue.append(PendingLog(id, index.toLong())) }
    assertEquals(ids, queue.drain().map { it.habitId })
  }

  @Test
  fun pendingLogsSkipCorruptLines() {
    val file = File(dir, "pending.log")
    file.writeText("garbage\n\nnotanumber walk\n123 \n 5 x\n456 run\n789 %zz\n")
    assertEquals(listOf(PendingLog("run", 456)), PendingLogFile(file).drain())
    assertEquals("", file.readText())
  }

  @Test
  fun pendingLogsAreCappedKeepingTheNewest() {
    val queue = PendingLogFile(File(dir, "pending.log"), maxEntries = 3)
    for (i in 1..5) queue.append(PendingLog("h", i.toLong()))
    assertEquals(listOf(3L, 4L, 5L), queue.drain().map { it.timestampMs })
  }

  @Test
  fun twoHandlesOnTheSameFileSeeEachOther() {
    // The widget process appends, the main process drains: separate instances, same file.
    val file = File(dir, "pending.log")
    PendingLogFile(file).append(PendingLog("walk", 1))
    PendingLogFile(file).append(PendingLog("walk", 2))
    assertEquals(2, PendingLogFile(file).drain().size)
    assertFalse(file.readText().isNotEmpty())
  }
}
