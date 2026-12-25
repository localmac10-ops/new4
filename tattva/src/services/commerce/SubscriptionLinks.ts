import { Linking, Platform } from "react-native";

/** Store-hosted subscription management. Play requires a direct link to its Subscription Center. */
export function openManageSubscriptions(androidPackage: string): Promise<void> {
  const url =
    Platform.OS === "ios"
      ? "https://apps.apple.com/account/subscriptions"
      : `https://play.google.com/store/account/subscriptions?package=${encodeURIComponent(androidPackage)}`;
  return Linking.openURL(url).then(() => undefined);
}
