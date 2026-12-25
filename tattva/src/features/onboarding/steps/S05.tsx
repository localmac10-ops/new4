import { View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { TactileSlider } from "../../../core/ui/Controls.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Scroll hours, 0.5h to 10h+, on a slider that ticks at every half hour. */
export function S05({ answers, patch, next }: StepProps) {
  return (
    <StepScaffold step="S05" onContinue={next}>
      <View style={{ gap: Spacing.xl, marginTop: Spacing.xl }}>
        <Txt variant="heroMetric" color="accentBurned" center testID="s05-value">
          {OnboardingDetailCopy.s05HoursValue(answers.dailyScrollHours)}
        </Txt>
        <TactileSlider
          value={answers.dailyScrollHours}
          min={0.5}
          max={10}
          step={0.5}
          onChange={(dailyScrollHours) => patch({ dailyScrollHours })}
        />
      </View>
    </StepScaffold>
  );
}
