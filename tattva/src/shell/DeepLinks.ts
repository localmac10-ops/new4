export type DeepLinkTarget = "swap" | "shield";

/**
 * Links the native side opens:
 * - `tattva://swap`: the block screen's "Tap to Swap Habit" button (iOS delivers it through a notification).
 * - `tattva://shield`: the Android "Repair Shield" notification.
 */
export function deepLinkTarget(url: unknown): DeepLinkTarget | null {
  if (typeof url !== "string") return null;
  const host = /^tattva:\/\/([a-z]+)\/?(?:[?#]|$)/.exec(url)?.[1];
  return host === "swap" || host === "shield" ? host : null;
}
