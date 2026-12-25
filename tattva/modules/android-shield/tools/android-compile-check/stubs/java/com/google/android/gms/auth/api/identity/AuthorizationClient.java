package com.google.android.gms.auth.api.identity;

import android.content.Intent;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public interface AuthorizationClient {
  Task<AuthorizationResult> authorize(AuthorizationRequest request);

  AuthorizationResult getAuthorizationResultFromIntent(Intent intent) throws ApiException;
}
