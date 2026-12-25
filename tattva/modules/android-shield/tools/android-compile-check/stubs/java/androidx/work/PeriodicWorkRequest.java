package androidx.work;

import java.util.concurrent.TimeUnit;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public final class PeriodicWorkRequest {
  private PeriodicWorkRequest() {}

  public static final class Builder {
    public Builder(Class<? extends ListenableWorker> workerClass, long repeatInterval, TimeUnit repeatIntervalTimeUnit) {}

    public PeriodicWorkRequest build() {
      return new PeriodicWorkRequest();
    }
  }
}
