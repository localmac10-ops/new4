package androidx.work;

import android.content.Context;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public abstract class ListenableWorker {
  private final Context appContext;

  public ListenableWorker(Context appContext, WorkerParameters workerParams) {
    this.appContext = appContext;
  }

  public final Context getApplicationContext() {
    return appContext;
  }

  public abstract static class Result {
    public static Result success() {
      return new Result() {};
    }

    public static Result retry() {
      return new Result() {};
    }

    public static Result failure() {
      return new Result() {};
    }
  }
}
