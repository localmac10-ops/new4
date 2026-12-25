import { openEncryptedStore } from "./EncryptedDb.ts";
import type { TattvaStore } from "./StoreTypes.ts";

/** Native builds. Metro picks openStore.web.ts on web, so import this file without an extension. */
export function openStore(): Promise<TattvaStore> {
  return openEncryptedStore();
}
