import { Pressable, StyleSheet, View } from "react-native";

import { Colors, type ColorToken } from "../tokens/Colors.ts";
import { Radii, Spacing } from "../tokens/Spacing.ts";
import { haptic } from "./haptics.ts";
import { Txt } from "./Txt.tsx";

interface ButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly testID?: string;
}

export function PrimaryButton({ label, onPress, disabled = false, tone = "accentTattva", testID }: ButtonProps & { readonly tone?: ColorToken }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: Colors[tone], opacity: disabled ? 0.35 : pressed ? 0.85 : 1 },
      ]}
    >
      <Txt variant="bodyBold" color="textOnAccent">
        {label}
      </Txt>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, disabled = false, testID }: ButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.secondary, { opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]}
    >
      <Txt variant="bodyBold">{label}</Txt>
    </Pressable>
  );
}

export function LinkButton({ label, onPress, color = "textSecondary", testID }: ButtonProps & { readonly color?: ColorToken }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} hitSlop={12} style={styles.link}>
      <Txt variant="caption" color={color}>
        {label}
      </Txt>
    </Pressable>
  );
}

interface ChoiceRowProps {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly detail?: string;
  readonly testID?: string;
}

/** Selectable row for single- and multi-choice questions. */
export function ChoiceRow({ label, selected, onPress, detail, testID }: ChoiceRowProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <View style={styles.choiceText}>
        <Txt variant="bodyBold">{label}</Txt>
        {detail === undefined ? null : (
          <Txt variant="caption" color="textSecondary">
            {detail}
          </Txt>
        )}
      </View>
      <View style={[styles.check, selected && styles.checkSelected]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 56,
    borderRadius: Radii.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
  },
  secondary: {
    minHeight: 52,
    borderRadius: Radii.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.bgElevated,
  },
  link: { alignItems: "center", paddingVertical: Spacing.sm },
  choice: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.bgElevated,
  },
  choiceSelected: { borderColor: Colors.accentTattva, backgroundColor: Colors.accentTattvaMuted },
  choiceText: { flex: 1, gap: Spacing.xs },
  check: {
    width: 22,
    height: 22,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: Colors.surfaceHighlight,
  },
  checkSelected: { borderColor: Colors.accentTattva, backgroundColor: Colors.accentTattva },
});
