import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ShieldCopy, ShieldTabCopy, type AndroidOemVendor } from "../../core/copy/ShieldCopy.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../core/tokens/Spacing.ts";
import { SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { ShieldBridge } from "../../services/native-bridge/ShieldBridge.ts";

/**
 * Per-manufacturer steps that stop aggressive battery managers from killing
 * the Shield service. Each step deep-links to the right settings screen where
 * the phone exposes one.
 */
export function OemFixWizard() {
  const [vendor, setVendor] = useState<AndroidOemVendor>("generic");
  const [noDeepLinkStep, setNoDeepLinkStep] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void ShieldBridge?.getOemVendor()
      .then((v) => {
        if (!cancelled) setVendor(v);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const steps = ShieldCopy.oemFixInstructions(vendor);
  const open = async (index: number) => {
    const opened = (await ShieldBridge?.openOemSettings(index).catch(() => false)) ?? false;
    setNoDeepLinkStep(opened ? null : index);
  };

  return (
    <View style={styles.list} testID="oem-fix-wizard">
      {steps.map((instruction, index) => (
        <View key={instruction} style={styles.step}>
          <Txt variant="caption" color="accentTattva">
            {index + 1}
          </Txt>
          <View style={styles.stepBody}>
            <Txt>{instruction}</Txt>
            <SecondaryButton label={ShieldTabCopy.oemOpenStep} onPress={() => void open(index)} />
            {noDeepLinkStep === index ? (
              <Txt variant="caption" color="textSecondary">
                {ShieldTabCopy.oemNoDeepLink}
              </Txt>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.md },
  step: {
    flexDirection: "row",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radii.lg,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  stepBody: { flex: 1, gap: Spacing.sm },
});
