import { useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Switch, View } from "react-native";
import Svg, { Path, Polyline } from "react-native-svg";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { Txt } from "../../../core/ui/Txt.tsx";
import { Wordmark } from "../../../core/ui/Wordmark.tsx";

/** S13: one dot per remaining year; the red ones are on course to be scrolled away. */
export function DotGrid({ totalYears, lostYears }: { readonly totalYears: number; readonly lostYears: number }) {
  const lost = Math.min(totalYears, Math.round(lostYears));
  return (
    <View style={styles.dots} accessibilityLabel={OnboardingDetailCopy.s13DotGridCaption}>
      {Array.from({ length: totalYears }, (_, i) => (
        <View
          key={i}
          style={[styles.dot, { backgroundColor: i < lost ? Colors.accentBurned : Colors.surfaceHighlight }]}
        />
      ))}
    </View>
  );
}

/** S08: an illustration of the idea (systems compound, willpower fades), labeled as such. */
export function ContrastChart() {
  return (
    <View style={styles.chart}>
      <Svg width="100%" height={140} viewBox="0 0 300 140" preserveAspectRatio="none">
        <Polyline
          points="0,120 60,100 120,78 180,54 240,32 300,12"
          fill="none"
          stroke={Colors.accentReclaimed}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Polyline
          points="0,120 60,84 120,74 180,96 240,116 300,128"
          fill="none"
          stroke={Colors.accentBurned}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </Svg>
      <View style={styles.legend}>
        <Txt variant="caption" color="accentReclaimed">
          {OnboardingDetailCopy.s08SystemLabel}
        </Txt>
        <Txt variant="caption" color="accentBurned">
          {OnboardingDetailCopy.s08WillpowerLabel}
        </Txt>
      </View>
      <Txt variant="caption" color="textMuted">
        {OnboardingDetailCopy.s08ChartNote}
      </Txt>
    </View>
  );
}

/** S24: finger signature. Strokes stay in memory only and are never stored. */
export function SignaturePad({ onInkChange }: { readonly onInkChange: (hasInk: boolean) => void }) {
  const [strokes, setStrokes] = useState<readonly string[]>([]);
  const current = useRef("");
  const report = useRef(onInkChange);
  report.current = onInkChange;

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        current.current = `M${e.nativeEvent.locationX.toFixed(1)} ${e.nativeEvent.locationY.toFixed(1)}`;
        const started = current.current;
        setStrokes((prev) => [...prev, started]);
      },
      onPanResponderMove: (e) => {
        current.current += ` L${e.nativeEvent.locationX.toFixed(1)} ${e.nativeEvent.locationY.toFixed(1)}`;
        const path = current.current;
        setStrokes((prev) => [...prev.slice(0, -1), path]);
        report.current(true);
      },
    }),
  ).current;

  return (
    <View style={styles.signature}>
      <View style={styles.signatureSurface} testID="signature-pad" {...responder.panHandlers}>
        <Svg width="100%" height="100%" pointerEvents="none">
          {strokes.map((d, i) => (
            <Path key={i} d={d} stroke={Colors.textPrimary} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </Svg>
        {strokes.length === 0 ? (
          <View style={styles.signatureHint} pointerEvents="none">
            <Txt color="textMuted">{OnboardingDetailCopy.s24SignHere}</Txt>
          </View>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        hitSlop={12}
        onPress={() => {
          setStrokes([]);
          onInkChange(false);
        }}
        style={styles.clear}
      >
        <Txt variant="caption" color="textSecondary">
          {OnboardingDetailCopy.s24Clear}
        </Txt>
      </Pressable>
    </View>
  );
}

/** S20: how the Lock Screen widget will look with the user's own first habit. */
export function WidgetPreview({ savedLabel, buttonLabel }: { readonly savedLabel: string; readonly buttonLabel: string }) {
  return (
    <View style={styles.widget}>
      <Wordmark size={20} />
      <Txt variant="heroMetric" color="accentReclaimed">
        {savedLabel}
      </Txt>
      <View style={styles.widgetButton}>
        <Txt variant="bodyBold" color="textOnAccent">
          {buttonLabel}
        </Txt>
      </View>
    </View>
  );
}

interface ToggleRowProps {
  readonly label: string;
  readonly value: boolean;
  readonly onChange: (value: boolean) => void;
  readonly note?: string;
  readonly disabled?: boolean;
  readonly testID?: string;
}

export function ToggleRow({ label, value, onChange, note, disabled = false, testID }: ToggleRowProps) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleText}>
        <Txt variant="bodyBold">{label}</Txt>
        {note === undefined ? null : (
          <Txt variant="caption" color="textSecondary">
            {note}
          </Txt>
        )}
      </View>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: Colors.accentTattva, false: Colors.surfaceHighlight }}
        thumbColor={Colors.textPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dot: { width: 14, height: 14, borderRadius: Radii.pill },
  chart: { gap: Spacing.sm, backgroundColor: Colors.bgElevated, borderRadius: Radii.lg, padding: Spacing.lg },
  legend: { flexDirection: "row", justifyContent: "space-between" },
  signature: { gap: Spacing.xs },
  signatureSurface: {
    height: 150,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceHighlight,
    borderStyle: "dashed",
    backgroundColor: Colors.bgElevated,
    overflow: "hidden",
  },
  signatureHint: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  clear: { alignSelf: "flex-end" },
  widget: {
    alignSelf: "center",
    width: 220,
    borderRadius: Radii.xl,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  widgetButton: {
    backgroundColor: Colors.accentReclaimed,
    borderRadius: Radii.md,
    paddingVertical: Spacing.sm,
    alignItems: "center",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.lg,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  toggleText: { flex: 1, gap: Spacing.xs },
});
