import { createMemoryStore } from "./MemoryStore.ts";
import type { TattvaStore } from "./StoreTypes.ts";

/** Web preview only: SQLCipher does not exist on web, so nothing is persisted. */
export async function openStore(): Promise<TattvaStore> {
  return createMemoryStore();
}
