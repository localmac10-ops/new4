import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { useMotion } from "../../../core/motion/useMotion.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

const LOADER_MS = 2500;

/** 2.5-second loader. The bar moves with translateX only, so it stays on the compositor. */
export function S12({ next }: StepProps) {
  const motion = useMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = motion.opacityOnly ? 1 : withTiming(1, { duration: LOADER_MS });
    const timer = setTimeout(next, LOADER_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.value - 1) * width }] }));

  return (
    <StepScaffold step="S12" footer={<View />}>
      <View style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View style={[styles.fill, bar]} />
      </View>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceBorder,
    overflow: "hidden",
    marginTop: Spacing.xxl,
  },
  fill: { height: 10, borderRadius: Radii.pill, backgroundColor: Colors.accentTattva },
});
