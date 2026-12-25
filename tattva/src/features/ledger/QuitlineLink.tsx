import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { orderedQuitlines, QuitlineCopy } from "../../core/copy/QuitlineCopy.ts";
import { tracksUse } from "../../core/math/LedgerCalculator.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { LinkButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Sheet } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";

/** The link to the quitline list, for nicotine users only. It never needs a plan. */
export function QuitlineLink({ onOpenChange }: { readonly onOpenChange?: (open: boolean) => void }) {
  const { snapshot, env } = useApp();
  const [open, setOpen] = useState(false);
  if (snapshot.profile === null || !tracksUse(snapshot.profile)) return null;

  const show = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  return (
    <>
      <LinkButton testID="quitline-open" label={QuitlineCopy.linkCta} color="accentReclaimed" onPress={() => show(true)} />
      <Sheet visible={open} onRequestClose={() => show(false)} testID="quitline-sheet">
        <View style={styles.stack}>
          <Txt variant="title">{QuitlineCopy.title}</Txt>
          <Txt variant="caption" color="textSecondary">
            {QuitlineCopy.intro}
          </Txt>
          <ScrollView style={styles.scroll}>
            {orderedQuitlines(env.locale).map((line) => (
              <Pressable
                key={line.region}
                testID={`quitline-${line.region}`}
                accessibilityRole="button"
                // A device that cannot dial leaves the number on screen.
                onPress={() => void Linking.openURL(`tel:${line.dial}`).catch(() => undefined)}
                style={styles.row}
              >
                <Txt variant="caption" color="textSecondary">
                  {`${line.country} · ${line.cost}`}
                </Txt>
                <Txt variant="title">{line.number}</Txt>
              </Pressable>
            ))}
          </ScrollView>
          <SecondaryButton testID="quitline-close" label={QuitlineCopy.close} onPress={() => show(false)} />
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.md },
  scroll: { maxHeight: 360 },
  row: { paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.surfaceBorder },
});
