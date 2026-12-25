import { useState } from "react";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { LinkButton } from "../../../core/ui/Buttons.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { BLOCKER_IN_BUILD, ShieldBridge } from "../../../services/native-bridge/ShieldBridge.ts";
import { ProminentDisclosureDialog } from "../../shield/ProminentDisclosureDialog.tsx";
import { PermissionMock } from "../components/PermissionMock.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/**
 * Shield permission prime.
 * iOS: a picture of the Screen Time prompt, then the real one.
 * Android: the standalone Prominent Disclosure. Settings open only after
 * "Agree"; "Not Now" continues with the Ledger alone.
 */
export function S17({ platform, patch, next, analytics }: StepProps) {
  const [disclosureOpen, setDisclosureOpen] = useState(false);

  const finish = (shieldChoice: "agreed" | "skipped") => {
    patch({ shieldChoice });
    analytics.track({ name: "shield_permission", result: shieldChoice });
    next();
  };

  if (platform === "android" && !BLOCKER_IN_BUILD) {
    return <StepScaffold step="S17" subhead={OnboardingDetailCopy.noBlockerNote} onContinue={() => finish("skipped")} />;
  }

  if (platform === "android") {
    return (
      <StepScaffold step="S17" onContinue={() => setDisclosureOpen(true)}>
        <ProminentDisclosureDialog
          visible={disclosureOpen}
          onAgree={() => {
            setDisclosureOpen(false);
            void (async () => {
              await ShieldBridge?.setProminentDisclosureAccepted(true);
              await ShieldBridge?.requestAuthorization();
            })().catch(() => undefined);
            finish("agreed");
          }}
          onDecline={() => {
            setDisclosureOpen(false);
            void ShieldBridge?.setProminentDisclosureAccepted(false).catch(() => undefined);
            finish("skipped");
          }}
        />
      </StepScaffold>
    );
  }

  const requestIos = async () => {
    const status = (await ShieldBridge?.requestAuthorization().catch(() => "denied" as const)) ?? "not_determined";
    if (status === "approved" || status === "denied") analytics.track({ name: "shield_permission", result: status });
    // Without the native module (web preview) the choice is kept so the next screens can be seen.
    finish(status === "denied" ? "skipped" : "agreed");
  };

  return (
    <StepScaffold
      step="S17"
      onContinue={() => void requestIos()}
      secondary={<LinkButton testID="s17-skip" label={OnboardingDetailCopy.s17IosSkip} onPress={() => finish("skipped")} />}
    >
      <PermissionMock
        title={OnboardingDetailCopy.s17IosMockTitle}
        body={OnboardingDetailCopy.s17IosMockBody}
        denyLabel={OnboardingDetailCopy.s17IosMockDeny}
        allowLabel={OnboardingDetailCopy.s17IosMockContinue}
      />
      <Txt variant="caption" color="textSecondary" center>
        {OnboardingDetailCopy.s17IosHint}
      </Txt>
    </StepScaffold>
  );
}
