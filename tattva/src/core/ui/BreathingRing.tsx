import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { useMotion } from "../motion/useMotion.ts";
import { Colors, type ColorToken } from "../tokens/Colors.ts";
import { Radii } from "../tokens/Spacing.ts";

interface BreathingRingProps {
  /** 0 = fully exhaled, 1 = fully inhaled. */
  readonly level: number;
  readonly tone?: ColorToken;
  readonly size?: number;
  readonly children?: ReactNode;
}

/** Pacer ring. Scales on Tier 1/2; on Tier 0 and reduced motion it only changes opacity. */
export function BreathingRing({ level, tone = "accentReclaimed", size = 220, children }: BreathingRingProps) {
  const motion = useMotion();
  const progress = useSharedValue(level);
  useEffect(() => {
    progress.value = motion.to(level, "gentle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);
  const flat = motion.flat;
  const ring = useAnimatedStyle(() => ({
    opacity: 0.35 + 0.65 * Math.min(1, Math.max(0, progress.value)),
    transform: [{ scale: flat ? 1 : 0.62 + 0.38 * progress.value }],
  }));
  return (
    <View style={[styles.host, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.ring,
          { width: size, height: size, borderColor: Colors[tone], backgroundColor: Colors.bgElevated },
          ring,
        ]}
      />
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: "center", justifyContent: "center", alignSelf: "center" },
  ring: { position: "absolute", borderRadius: Radii.pill, borderWidth: 6 },
  center: { alignItems: "center", justifyContent: "center" },
});
