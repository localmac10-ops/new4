import { useEffect, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { useMotion } from "../motion/useMotion.ts";
import type { MotionRole } from "../motion/MotionSpecs.ts";
import { Colors } from "../tokens/Colors.ts";
import { Radii, Spacing } from "../tokens/Spacing.ts";

export function Card({ children, style }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle> }) {
  const { surface } = useMotion();
  return <View style={[styles.card, { backgroundColor: surface.cardBackground }, style]}>{children}</View>;
}

/**
 * Entrance used by every screen and modal: opacity plus a short translateY,
 * both GPU-composited. With reduced motion only opacity changes.
 */
export function Entrance({ children, role = "gentle", style }: { readonly children: ReactNode; readonly role?: MotionRole; readonly style?: StyleProp<ViewStyle> }) {
  const motion = useMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = motion.to(1, role);
    // Runs once per mount; callers remount with a key to replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const offset = motion.opacityOnly ? 0 : 14;
  const animated = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, progress.value)),
    transform: [{ translateY: (1 - progress.value) * offset }],
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

interface SheetProps {
  readonly visible: boolean;
  readonly onRequestClose: () => void;
  readonly children: ReactNode;
  readonly testID?: string;
}

/** Bottom sheet modal. The backdrop is a solid tint on every tier (no live blur). */
export function Sheet({ visible, onRequestClose, children, testID }: SheetProps) {
  const { surface } = useMotion();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onRequestClose} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: surface.modalBackdrop }]} onPress={onRequestClose} accessibilityLabel="Close" />
      <View style={styles.sheetHost} pointerEvents="box-none">
        {visible ? (
          <Entrance role="gentle" style={styles.sheet}>
            <View testID={testID}>{children}</View>
          </Entrance>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  backdrop: { ...StyleSheet.absoluteFill },
  sheetHost: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: Colors.bgElevated,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.xxl,
    paddingBottom: Spacing.section,
    gap: Spacing.lg,
  },
});
