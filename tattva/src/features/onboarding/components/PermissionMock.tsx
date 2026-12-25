import { StyleSheet, View } from "react-native";

import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { Txt } from "../../../core/ui/Txt.tsx";

interface PermissionMockProps {
  readonly title: string;
  readonly body?: string;
  readonly denyLabel: string;
  readonly allowLabel: string;
}

/**
 * A picture of the system dialog that comes next, with a hand on the button to
 * tap. It is not interactive; the real prompt is raised by the step's button.
 */
export function PermissionMock({ title, body, denyLabel, allowLabel }: PermissionMockProps) {
  return (
    <View style={styles.host} accessible accessibilityLabel={title}>
      <View style={styles.dialog}>
        <View style={styles.text}>
          <Txt variant="bodyBold" center>
            {title}
          </Txt>
          {body === undefined ? null : (
            <Txt variant="caption" color="textSecondary" center>
              {body}
            </Txt>
          )}
        </View>
        <View style={styles.buttons}>
          <View style={styles.button}>
            <Txt color="textMuted">{denyLabel}</Txt>
          </View>
          <View style={[styles.button, styles.allow]}>
            <Txt variant="bodyBold" color="accentTattva">
              {allowLabel}
            </Txt>
          </View>
        </View>
      </View>
      <Txt style={styles.hand}>👆</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: "center", marginTop: Spacing.lg },
  dialog: {
    width: "88%",
    borderRadius: Radii.lg,
    backgroundColor: Colors.surfaceHighlight,
    overflow: "hidden",
  },
  text: { padding: Spacing.xl, gap: Spacing.sm },
  buttons: { flexDirection: "row", borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  button: { flex: 1, alignItems: "center", paddingVertical: Spacing.md },
  allow: { borderLeftWidth: 1, borderLeftColor: Colors.surfaceBorder },
  hand: { fontSize: 34, lineHeight: 42, marginLeft: "44%" },
});
