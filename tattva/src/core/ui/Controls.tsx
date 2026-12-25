import { useEffect, useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { Colors, type ColorToken } from "../tokens/Colors.ts";
import { Radii, Spacing } from "../tokens/Spacing.ts";
import { haptic } from "./haptics.ts";
import { Txt } from "./Txt.tsx";

export function ProgressBar({ fraction, tone = "accentTattva" }: { readonly fraction: number; readonly tone?: ColorToken }) {
  const clamped = Math.min(1, Math.max(0, fraction));
  return (
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}>
      <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: Colors[tone] }]} />
    </View>
  );
}

interface StepperProps {
  readonly value: number;
  readonly step: number;
  readonly min: number;
  readonly max: number;
  readonly onChange: (value: number) => void;
  readonly formatValue: (value: number) => string;
  readonly testID?: string;
}

/** − value + control for money, age and counts. */
export function Stepper({ value, step, min, max, onChange, formatValue, testID }: StepperProps) {
  const change = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next !== value) {
      haptic.tick();
      onChange(next);
    }
  };
  return (
    <View style={styles.stepper}>
      <Pressable testID={testID ? `${testID}-minus` : undefined} accessibilityRole="button" accessibilityLabel="Decrease" onPress={() => change(-step)} style={styles.stepButton}>
        <Txt variant="headline">−</Txt>
      </Pressable>
      <Txt variant="heroMetric" testID={testID ? `${testID}-value` : undefined}>
        {formatValue(value)}
      </Txt>
      <Pressable testID={testID ? `${testID}-plus` : undefined} accessibilityRole="button" accessibilityLabel="Increase" onPress={() => change(step)} style={styles.stepButton}>
        <Txt variant="headline">+</Txt>
      </Pressable>
    </View>
  );
}

interface SliderProps {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (value: number) => void;
}

/** Drag slider that ticks a haptic at every step. */
export function TactileSlider({ value, min, max, step, onChange }: SliderProps) {
  const [width, setWidth] = useState(0);
  const latest = useRef({ value, width, onChange });
  latest.current = { value, width, onChange };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => update(e.nativeEvent.locationX),
      onPanResponderMove: (e) => update(e.nativeEvent.locationX),
    }),
  ).current;

  function update(x: number) {
    const { width: w, value: current, onChange: emit } = latest.current;
    if (w <= 0) return;
    const ratio = Math.min(1, Math.max(0, x / w));
    const snapped = Math.round((min + ratio * (max - min)) / step) * step;
    if (snapped !== current) {
      haptic.tick();
      emit(snapped);
    }
  }

  const ratio = (value - min) / (max - min);
  return (
    <View
      style={styles.sliderHit}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="adjustable"
      accessibilityValue={{ min, max, now: value }}
      {...responder.panHandlers}
    >
      <View pointerEvents="none" style={styles.sliderTrack}>
        <View style={[styles.sliderFill, { width: `${ratio * 100}%` }]} />
      </View>
      <View pointerEvents="none" style={[styles.thumb, { left: Math.max(0, ratio * width - 14) }]} />
    </View>
  );
}

interface HoldButtonProps {
  readonly label: string;
  readonly holdMs: number;
  readonly onComplete: () => void;
  readonly onProgress?: (fraction: number) => void;
  readonly disabled?: boolean;
  readonly tone?: ColorToken;
  readonly testID?: string;
}

/** Press-and-hold commit button with a haptic ramp. Releasing early resets it. */
export function HoldButton({ label, holdMs, onComplete, onProgress, disabled = false, tone = "accentReclaimed", testID }: HoldButtonProps) {
  const [fraction, setFraction] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const done = useRef(false);

  const stop = () => {
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const report = (f: number) => {
    setFraction(f);
    onProgress?.(f);
  };

  const start = () => {
    if (disabled || done.current) return;
    const startedAt = Date.now();
    let lastTick = 0;
    stop();
    timer.current = setInterval(() => {
      const f = Math.min(1, (Date.now() - startedAt) / holdMs);
      report(f);
      // Ticks get closer together as the hold nears completion.
      const tickEvery = 260 - 200 * f;
      if (Date.now() - lastTick > tickEvery) {
        lastTick = Date.now();
        haptic.tick();
      }
      if (f >= 1) {
        stop();
        done.current = true;
        haptic.success();
        onComplete();
      }
    }, 50);
  };

  const cancel = () => {
    if (done.current) return;
    stop();
    report(0);
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityHint="Press and hold"
      disabled={disabled}
      onPressIn={start}
      onPressOut={cancel}
      style={[styles.hold, { borderColor: Colors[tone], opacity: disabled ? 0.35 : 1 }]}
    >
      <View style={[styles.holdFill, { width: `${fraction * 100}%`, backgroundColor: Colors[tone] }]} />
      <Txt variant="bodyBold">{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: Radii.pill, backgroundColor: Colors.surfaceBorder, overflow: "hidden" },
  fill: { height: 6, borderRadius: Radii.pill },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.lg },
  stepButton: {
    width: 56,
    height: 56,
    borderRadius: Radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  sliderHit: { height: 44, justifyContent: "center" },
  sliderTrack: { height: 8, borderRadius: Radii.pill, backgroundColor: Colors.surfaceBorder, overflow: "hidden" },
  sliderFill: { height: 8, backgroundColor: Colors.accentBurned },
  thumb: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: Radii.pill,
    backgroundColor: Colors.textPrimary,
  },
  hold: {
    minHeight: 60,
    borderRadius: Radii.lg,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: Colors.bgElevated,
  },
  holdFill: { position: "absolute", left: 0, top: 0, bottom: 0, opacity: 0.45 },
});
