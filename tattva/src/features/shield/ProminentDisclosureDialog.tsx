import { Modal, ScrollView, StyleSheet, View } from "react-native";

import { ShieldCopy, ShieldTabCopy } from "../../core/copy/ShieldCopy.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../core/tokens/Spacing.ts";
import { PrimaryButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Txt } from "../../core/ui/Txt.tsx";

interface ProminentDisclosureDialogProps {
  readonly visible: boolean;
  readonly onAgree: () => void;
  readonly onDecline: () => void;
}

/**
 * Google Play Prominent Disclosure for the AccessibilityService. It stands
 * alone (not inside a privacy policy), states exactly what is detected and
 * why, needs an affirmative tap, and declining leaves the rest of the app
 * usable. The system back button counts as declining.
 */
export function ProminentDisclosureDialog({ visible, onAgree, onDecline }: ProminentDisclosureDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.dialog} testID="prominent-disclosure">
          <ScrollView contentContainerStyle={styles.text}>
            <Txt variant="title">{ShieldCopy.androidProminentDisclosureTitle}</Txt>
            <Txt>{ShieldCopy.androidProminentDisclosureBody}</Txt>
            <Txt variant="caption" color="textSecondary">
              {ShieldTabCopy.disclosureFooter}
            </Txt>
          </ScrollView>
          <PrimaryButton testID="disclosure-agree" label={ShieldCopy.androidProminentDisclosureAgree} onPress={onAgree} />
          <SecondaryButton testID="disclosure-decline" label={ShieldCopy.androidProminentDisclosureDecline} onPress={onDecline} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.bgModalSolid,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xxl,
  },
  dialog: {
    width: "100%",
    maxWidth: 460,
    maxHeight: "86%",
    backgroundColor: Colors.bgElevated,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  text: { gap: Spacing.md, paddingBottom: Spacing.sm },
});
