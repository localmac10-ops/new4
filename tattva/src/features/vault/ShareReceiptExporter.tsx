import * as Sharing from "expo-sharing";
import { useCallback, useRef, type ComponentRef, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { captureRef } from "react-native-view-shot";

import { useApp } from "../../shell/AppContext.tsx";
import { LedgerCopy, LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { VaultCopy } from "../../core/copy/VaultCopy.ts";
import { calculateLedgerSummary } from "../../core/math/LedgerCalculator.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { Txt } from "../../core/ui/Txt.tsx";
import { Wordmark } from "../../core/ui/Wordmark.tsx";

const CANVAS_WIDTH = 360;
const CANVAS_HEIGHT = 640;

export interface ShareReceipt {
  /** False where image capture is not possible (web preview). */
  readonly available: boolean;
  /** Mount this once in the screen that offers sharing. It renders off-screen. */
  readonly canvas: ReactNode;
  share(): Promise<void>;
}

/**
 * Renders the 9:16 share receipt off-screen and hands a 1080x1920 PNG to the
 * system share sheet. Only totals appear on it: no name, age or habit titles.
 */
export function useShareReceipt(): ShareReceipt {
  const { snapshot, money } = useApp();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const available = Platform.OS !== "web";

  const share = useCallback(async () => {
    if (!available || ref.current === null) return;
    const uri = await captureRef(ref, { format: "png", quality: 1, width: 1080, height: 1920, result: "tmpfile" });
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "image/png" });
  }, [available]);

  const profile = snapshot.profile;
  const summary = profile === null ? null : calculateLedgerSummary(profile, snapshot.events);

  const canvas =
    !available || profile === null || summary === null ? null : (
      <View style={styles.offscreen} pointerEvents="none">
        <View ref={ref} collapsable={false} style={styles.canvas}>
          <Wordmark size={44} />
          <View style={styles.middle}>
            <Txt variant="caption" color="accentTattva">
              {VaultCopy.shareTitle}
            </Txt>
            <Txt variant="heroMetric" color="accentReclaimed">
              {money(summary.totalCashSaved)}
            </Txt>
            <Txt center color="textSecondary">
              {LedgerCopy.savedAgainstBurnedLine(money(summary.annualCashBurn), profile.primaryViceLabel)}
            </Txt>
            <Txt variant="bodyBold">{LedgerHomeCopy.minutesTotal(summary.totalMinutesReclaimed)}</Txt>
          </View>
          <Txt variant="caption" color="textMuted">
            {VaultCopy.shareFooter}
          </Txt>
        </View>
      </View>
    );

  return { available, canvas, share };
}

const styles = StyleSheet.create({
  offscreen: { position: "absolute", left: -10_000, top: 0 },
  canvas: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    backgroundColor: Colors.bgObsidian,
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.section,
  },
  middle: { alignItems: "center", gap: Spacing.md },
});
