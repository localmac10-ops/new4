import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { LedgerCopy } from "../../../core/copy/LedgerCopy.ts";
import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { calculateAnnualCashBurn, calculateCashUnit } from "../../../core/math/LedgerCalculator.ts";
import { useMotion } from "../../../core/motion/useMotion.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { Txt } from "../../../core/ui/Txt.tsx";
import { Wordmark } from "../../../core/ui/Wordmark.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

const FLIP_EVERY_MS = 2400;

/** Hero hook: a card that flips between what is burning and what one swap saves. Figures are the example defaults for the device currency. */
export function S01({ profile, money, next }: StepProps) {
  const motion = useMotion();
  const flip = useSharedValue(0);
  const face = useRef(0);

  useEffect(() => {
    const interval = setInterval(() => {
      face.current = face.current === 0 ? 1 : 0;
      flip.value = motion.to(face.current, "gentle");
    }, FLIP_EVERY_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motion.tier, motion.reduceMotion]);

  const flat = motion.flat;
  const burned = useAnimatedStyle(() =>
    flat
      ? { opacity: 1 - flip.value }
      : {
          opacity: flip.value < 0.5 ? 1 : 0,
          transform: [{ perspective: 900 }, { rotateY: `${flip.value * 180}deg` }],
        },
  );
  const saved = useAnimatedStyle(() =>
    flat
      ? { opacity: flip.value }
      : {
          opacity: flip.value >= 0.5 ? 1 : 0,
          transform: [{ perspective: 900 }, { rotateY: `${flip.value * 180 + 180}deg` }],
        },
  );

  return (
    <StepScaffold step="S01" onContinue={next}>
      <View style={styles.brand}>
        <Wordmark size={40} />
      </View>
      <View style={styles.stage}>
        <Animated.View style={[styles.face, { backgroundColor: Colors.accentBurnedMuted, borderColor: Colors.accentBurned }, burned]}>
          <Txt variant="heroMetric" color="accentBurned" testID="s01-burned">
            {OnboardingDetailCopy.s01BurnedFace(money(calculateAnnualCashBurn(profile)))}
          </Txt>
        </Animated.View>
        <Animated.View style={[styles.face, { backgroundColor: Colors.accentReclaimedMuted, borderColor: Colors.accentReclaimed }, saved]}>
          <Txt variant="heroMetric" color="accentReclaimed">
            {LedgerCopy.savedBadge(money(calculateCashUnit(profile)))}
          </Txt>
        </Animated.View>
      </View>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: "center", marginTop: Spacing.lg },
  stage: { height: 180, marginTop: Spacing.lg },
  face: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radii.xl,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    backfaceVisibility: "hidden",
  },
});
