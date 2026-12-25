import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { LinkButton } from "../../../core/ui/Buttons.tsx";
import { requestReminderPermission, scheduleTriggerReminders } from "../../../services/notifications/Reminders.ts";
import { PermissionMock } from "../components/PermissionMock.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Notification prime: a picture of the prompt, then the real system prompt. */
export function S19({ answers, next, analytics }: StepProps) {
  const enable = async () => {
    const granted = await requestReminderPermission().catch(() => false);
    analytics.track({ name: "notification_permission", granted });
    if (granted) await scheduleTriggerReminders(answers.triggerWindows).catch(() => undefined);
    next();
  };
  return (
    <StepScaffold
      step="S19"
      onContinue={() => void enable()}
      secondary={<LinkButton testID="s19-skip" label={OnboardingDetailCopy.s19Skip} onPress={next} />}
    >
      <PermissionMock
        title={OnboardingDetailCopy.s19MockTitle}
        denyLabel={OnboardingDetailCopy.s19MockDeny}
        allowLabel={OnboardingDetailCopy.s19MockAllow}
      />
    </StepScaffold>
  );
}
