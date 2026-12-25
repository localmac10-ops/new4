import { StyleSheet, View } from "react-native";

import { LedgerCopy, LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { isFeatureEnabled } from "../../core/flags/FeatureFlags.ts";
import { useMotion } from "../../core/motion/useMotion.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../core/tokens/Spacing.ts";
import { Txt } from "../../core/ui/Txt.tsx";

interface BurnedVsSavedCardProps {
  /** Formatted annual burn, e.g. "$2,410". */
  readonly burnedValue: string;
  /** Formatted total reclaimed, e.g. "$8.50". */
  readonly savedValue: string;
  readonly stamp?: string;
  readonly footer?: string;
  readonly testID?: string;
}

/** The signature artifact: what was burning, next to what has been reclaimed against it. */
export function BurnedVsSavedCard({ burnedValue, savedValue, stamp, footer, testID }: BurnedVsSavedCardProps) {
  const { surface, tier } = useMotion();
  const foil = isFeatureEnabled("holographicFoilShader", tier);
  return (
    <View
      testID={testID}
      style={[styles.card, { backgroundColor: surface.cardBackground }, foil && styles.foil]}
    >
      <View style={styles.header}>
        <Txt variant="caption" color="accentTattva">
          {LedgerCopy.cardHeader}
        </Txt>
        {stamp === undefined ? null : (
          <Txt variant="caption" color="textSecondary">
            {stamp}
          </Txt>
        )}
      </View>
      <View style={styles.columns}>
        <View style={[styles.column, { backgroundColor: Colors.accentBurnedMuted }]}>
          <Txt variant="caption" color="accentBurned">
            {LedgerHomeCopy.burnedLabel}
          </Txt>
          <Txt variant="title" color="accentBurned" numberOfLines={1}>
            {burnedValue}
            {LedgerHomeCopy.perYear}
          </Txt>
        </View>
        <View style={[styles.column, { backgroundColor: Colors.accentReclaimedMuted }]}>
          <Txt variant="caption" color="accentReclaimed">
            {LedgerHomeCopy.reclaimedLabel}
          </Txt>
          <Txt variant="title" color="accentReclaimed" numberOfLines={1}>
            {savedValue}
          </Txt>
        </View>
      </View>
      {footer === undefined ? null : (
        <Txt variant="caption" color="textSecondary">
          {footer}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  foil: { borderColor: Colors.accentTattva },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.sm },
  columns: { flexDirection: "row", gap: Spacing.md },
  column: { flex: 1, borderRadius: Radii.lg, padding: Spacing.lg, gap: Spacing.xs },
});
