import { StyleSheet, View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Feed-only edge: the infinite feed is blocked, direct messages stay open. */
export function S11({ next }: StepProps) {
  return (
    <StepScaffold step="S11" onContinue={next}>
      <View style={styles.row}>
        <View style={[styles.tile, { backgroundColor: Colors.accentBurnedMuted, borderColor: Colors.accentBurned }]}>
          <Txt variant="headline" color="accentBurned">
            ✕
          </Txt>
          <Txt variant="bodyBold" color="accentBurned" center>
            {OnboardingDetailCopy.s11BlockedLabel}
          </Txt>
        </View>
        <View style={[styles.tile, { backgroundColor: Colors.accentReclaimedMuted, borderColor: Colors.accentReclaimed }]}>
          <Txt variant="headline" color="accentReclaimed">
            ✓
          </Txt>
          <Txt variant="bodyBold" color="accentReclaimed" center>
            {OnboardingDetailCopy.s11OpenLabel}
          </Txt>
        </View>
      </View>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: Spacing.md, marginTop: Spacing.lg },
  tile: {
    flex: 1,
    minHeight: 150,
    borderRadius: Radii.xl,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
});
