package com.google.android.gms.tasks;

/** STUB written by hand for tools/android-compile-check. Not the real library class. */
public abstract class Task<TResult> {
  public abstract Task<TResult> addOnSuccessListener(OnSuccessListener<? super TResult> listener);

  public abstract Task<TResult> addOnFailureListener(OnFailureListener listener);

  public abstract Task<TResult> addOnCanceledListener(OnCanceledListener listener);
}
