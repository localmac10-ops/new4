import { Pressable, StyleSheet } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { isShieldDegraded } from "../../shell/AppLogic.ts";
import { ShieldCopy } from "../../core/copy/ShieldCopy.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../core/tokens/Spacing.ts";
import { Txt } from "../../core/ui/Txt.tsx";
import { ShieldBridge } from "../../services/native-bridge/ShieldBridge.ts";

/** Shown on every tab when blocking should be on but the OS side has stopped. One tap repairs it. */
export function ShieldHealthBanner() {
  const app = useApp();
  const { settings } = app.snapshot;
  if (ShieldBridge === null) return null;
  if (!isShieldDegraded(settings.shieldEnabled, app.shieldStatus, Date.now(), app.env.platform)) return null;

  const repair = async () => {
    app.analytics.track({ name: "shield_repair_tapped" });
    await ShieldBridge?.repair().catch(() => undefined);
    await app.refreshShieldStatus();
  };

  return (
    <Pressable testID="shield-health-banner" accessibilityRole="button" onPress={() => void repair()} style={styles.banner}>
      <Txt variant="caption" color="textOnAccent">
        {ShieldCopy.heartbeatDegradedBanner}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Colors.accentTattva,
    borderRadius: Radii.md,
    marginHorizontal: Spacing.xxl,
    marginTop: Spacing.sm,
    padding: Spacing.md,
  },
});
