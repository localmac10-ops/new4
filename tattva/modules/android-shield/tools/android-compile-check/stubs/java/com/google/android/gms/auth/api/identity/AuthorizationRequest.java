package com.google.android.gms.auth.api.identity;

import com.google.android.gms.common.api.Scope;
import java.util.List;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public final class AuthorizationRequest {
  private AuthorizationRequest() {}

  public static Builder builder() {
    return new Builder();
  }

  public static final class Builder {
    public Builder setRequestedScopes(List<Scope> requestedScopes) {
      return this;
    }

    public AuthorizationRequest build() {
      return new AuthorizationRequest();
    }
  }
}
