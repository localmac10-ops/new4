package androidx.work;

import android.content.Context;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public abstract class WorkManager {
  public static WorkManager getInstance(Context context) {
    throw new UnsupportedOperationException("stub");
  }

  public abstract Operation enqueueUniquePeriodicWork(
      String uniqueWorkName, ExistingPeriodicWorkPolicy existingPeriodicWorkPolicy, PeriodicWorkRequest periodicWork);

  public abstract Operation cancelUniqueWork(String uniqueWorkName);
}
