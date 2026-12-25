package androidx.work;

import android.content.Context;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public abstract class Worker extends ListenableWorker {
  public Worker(Context context, WorkerParameters workerParams) {
    super(context, workerParams);
  }

  public abstract Result doWork();
}
