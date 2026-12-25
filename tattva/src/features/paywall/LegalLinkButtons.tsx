import { useState } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";

import { LegalLinks } from "../../core/copy/AppCopy.ts";
import { LegalCopy } from "../../core/copy/LegalCopy.ts";
import { PaywallCopy } from "../../core/copy/PaywallCopy.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { LinkButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Sheet } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";

type LegalPage = keyof typeof LegalLinks;

/** Privacy and Terms: the hosted page when the build has its URL, otherwise the bundled draft. */
export function LegalLinkButtons() {
  const [page, setPage] = useState<LegalPage | null>(null);

  const open = (target: LegalPage) => {
    const url = LegalLinks[target];
    if (url === undefined || url === "") setPage(target);
    else void Linking.openURL(url).catch(() => setPage(target));
  };

  return (
    <>
      <LinkButton testID="legal-privacy" label={PaywallCopy.privacyLabel} onPress={() => open("privacy")} />
      <LinkButton testID="legal-terms" label={PaywallCopy.termsLabel} onPress={() => open("terms")} />
      <Sheet visible={page !== null} onRequestClose={() => setPage(null)} testID="legal-sheet">
        {page === null ? null : (
          <View style={styles.stack}>
            <Txt variant="title">{page === "privacy" ? PaywallCopy.privacyLabel : PaywallCopy.termsLabel}</Txt>
            <Txt variant="caption" color="accentTattva">
              {LegalCopy.draftNote}
            </Txt>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.stack}>
              {LegalCopy[page].map((paragraph) => (
                <Txt key={paragraph} color="textSecondary">
                  {paragraph}
                </Txt>
              ))}
            </ScrollView>
            <SecondaryButton testID="legal-close" label={PaywallCopy.close} onPress={() => setPage(null)} />
          </View>
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.md },
  scroll: { maxHeight: 420 },
});
