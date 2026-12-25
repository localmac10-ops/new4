import { useEffect, useState } from "react";
import { Modal, StyleSheet, View } from "react-native";

import { LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { BreathingRing } from "../../core/ui/BreathingRing.tsx";
import { LinkButton } from "../../core/ui/Buttons.tsx";
import { haptic } from "../../core/ui/haptics.ts";
import { Txt } from "../../core/ui/Txt.tsx";
import { QuitlineLink } from "./QuitlineLink.tsx";

const PAUSE_SECONDS = 60;
const BREATH_SECONDS = 5;

interface UrgePanicModalProps {
  readonly visible: boolean;
  readonly onComplete: () => void;
  readonly onCancel: () => void;
}

/** 60-second breathing pacer. Finishing it is what earns the reclaim; cancelling earns nothing. */
export function UrgePanicModal({ visible, onComplete, onCancel }: UrgePanicModalProps) {
  const [elapsed, setElapsed] = useState(0);
  const [quitlinesOpen, setQuitlinesOpen] = useState(false);

  // The pacer stops while the quitline list is open and starts over when it closes.
  useEffect(() => {
    if (!visible || quitlinesOpen) return undefined;
    setElapsed(0);
    const startedAt = Date.now();
    const interval = setInterval(() => {
      setElapsed(Math.min(PAUSE_SECONDS, Math.floor((Date.now() - startedAt) / 1000)));
    }, 250);
    return () => {
      clearInterval(interval);
      // Left at 60, the next opening would count as finished before it began.
      setElapsed(0);
    };
  }, [visible, quitlinesOpen]);

  const inhaling = Math.floor(elapsed / BREATH_SECONDS) % 2 === 0;

  useEffect(() => {
    if (visible) haptic.tick();
  }, [visible, inhaling]);

  useEffect(() => {
    if (visible && elapsed >= PAUSE_SECONDS) onComplete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, elapsed]);

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.root} testID="urge-modal">
        <Txt variant="headline" center>
          {LedgerHomeCopy.urgeTitle}
        </Txt>
        <BreathingRing level={inhaling ? 1 : 0} tone="accentTattva">
          <Txt variant="title">{inhaling ? LedgerHomeCopy.urgeBreatheIn : LedgerHomeCopy.urgeBreatheOut}</Txt>
          <Txt variant="heroMetric" testID="urge-seconds">
            {LedgerHomeCopy.urgeSecondsLeft(PAUSE_SECONDS - elapsed)}
          </Txt>
        </BreathingRing>
        <QuitlineLink onOpenChange={setQuitlinesOpen} />
        <LinkButton testID="urge-cancel" label={LedgerHomeCopy.urgeCancel} onPress={onCancel} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bgObsidian,
    alignItems: "center",
    justifyContent: "space-around",
    padding: Spacing.xxl,
  },
});
