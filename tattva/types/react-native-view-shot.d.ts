/**
 * The package ships raw TSX as its types, which does not compile under this
 * project's strict settings. Only the one function the app uses is declared.
 */
declare module "react-native-view-shot" {
  import type { RefObject } from "react";

  export interface CaptureOptions {
    format?: "png" | "jpg" | "webm";
    quality?: number;
    width?: number;
    height?: number;
    result?: "tmpfile" | "base64" | "data-uri";
  }

  /** Resolves a file URI (or encoded string, depending on `result`). */
  export function captureRef(target: RefObject<unknown>, options?: CaptureOptions): Promise<string>;
}
