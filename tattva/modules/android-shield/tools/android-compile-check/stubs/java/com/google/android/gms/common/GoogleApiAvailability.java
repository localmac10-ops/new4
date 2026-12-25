package com.google.android.gms.common;

import android.content.Context;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public class GoogleApiAvailability {
  public static GoogleApiAvailability getInstance() {
    return new GoogleApiAvailability();
  }

  public int isGooglePlayServicesAvailable(Context context) {
    return ConnectionResult.SUCCESS;
  }
}
