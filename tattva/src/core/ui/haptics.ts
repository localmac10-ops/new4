import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const enabled = Platform.OS !== "web";

export const haptic = {
  tap: (): void => {
    if (enabled) void Haptics.selectionAsync();
  },
  tick: (): void => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },
  heavy: (): void => {
    if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  },
  success: (): void => {
    if (enabled) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },
};
