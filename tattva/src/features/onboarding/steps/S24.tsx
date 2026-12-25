import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { OnboardingCopy, OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { calculateAnnualCashBurn, calculateAnnualHoursLost } from "../../../core/math/LedgerCalculator.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { HoldButton } from "../../../core/ui/Controls.tsx";
import { Card, Entrance } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { SignaturePad } from "../components/Visuals.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

const COMMIT_HOLD_MS = 1800;
const STAMP_VISIBLE_MS = 1200;

/** Physical pledge: sign, hold 1.8 seconds through a haptic ramp, get the COMMITTED stamp. No account is created. */
export function S24({ profile, money, answers, patch, next }: StepProps) {
  const [hasInk, setHasInk] = useState(false);
  const committed = answers.pledgeSigned;

  useEffect(() => {
    if (!committed) return undefined;
    const timer = setTimeout(next, STAMP_VISIBLE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [committed]);

  const hours = profile.dailyScrollHours > 0 ? calculateAnnualHoursLost(profile.dailyScrollHours) : null;

  return (
    <StepScaffold
      step="S24"
      footer={
        <HoldButton
          testID="s24-hold"
          label={OnboardingCopy.S24.cta}
          holdMs={COMMIT_HOLD_MS}
          disabled={!hasInk || committed}
          tone="accentTattva"
          onComplete={() => patch({ pledgeSigned: true })}
        />
      }
    >
      <Card>
        <Txt variant="receiptMono" testID="s24-pledge">
          {OnboardingDetailCopy.s24Pledge(money(calculateAnnualCashBurn(profile)), hours)}
        </Txt>
        {answers.firstName.trim() === "" ? null : (
          <Txt variant="caption" color="textSecondary">
            {answers.firstName.trim()}
          </Txt>
        )}
        <View>
          <SignaturePad onInkChange={setHasInk} />
          {committed ? (
            <View style={styles.stampHost} pointerEvents="none">
              <Entrance role="celebration">
                <View style={styles.stamp}>
                  <Txt variant="title" color="accentReclaimed" testID="s24-stamp">
                    {OnboardingDetailCopy.s24Stamp}
                  </Txt>
                </View>
              </Entrance>
            </View>
          ) : null}
        </View>
      </Card>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  stampHost: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  stamp: {
    borderWidth: 3,
    borderColor: Colors.accentReclaimed,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.bgObsidian,
    transform: [{ rotate: "-8deg" }],
  },
});
