import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { LedgerHomeCopy } from "../core/copy/LedgerCopy.ts";
import { ShieldTabCopy } from "../core/copy/ShieldCopy.ts";
import { TaperCopy } from "../core/copy/TaperCopy.ts";
import { VaultCopy } from "../core/copy/VaultCopy.ts";
import { useMotion } from "../core/motion/useMotion.ts";
import { Colors } from "../core/tokens/Colors.ts";
import { Spacing } from "../core/tokens/Spacing.ts";
import { haptic } from "../core/ui/haptics.ts";
import { Entrance } from "../core/ui/Surfaces.tsx";
import { Txt } from "../core/ui/Txt.tsx";
import { LedgerHomeScreen } from "../features/ledger/LedgerHomeScreen.tsx";
import { PaywallGateProvider } from "../features/paywall/PaywallGate.tsx";
import { ShieldHealthBanner } from "../features/shield/ShieldHealthBanner.tsx";
import { ShieldTabScreen } from "../features/shield/ShieldTabScreen.tsx";
import { TaperTabScreen } from "../features/taper/TaperTabScreen.tsx";
import { VaultTabScreen } from "../features/vault/VaultTabScreen.tsx";
import { onNotificationLink } from "../services/notifications/Reminders.ts";
import { deepLinkTarget } from "./DeepLinks.ts";

const TABS = [
  { id: "ledger", label: LedgerHomeCopy.tabTitle },
  { id: "shield", label: ShieldTabCopy.tabTitle },
  { id: "taper", label: TaperCopy.tabTitle },
  { id: "vault", label: VaultCopy.tabTitle },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function MainTabs() {
  const motion = useMotion();
  const [tab, setTab] = useState<TabId>("ledger");
  const [shieldSwapPending, setShieldSwapPending] = useState(false);

  useEffect(() => {
    const open = (url: unknown) => {
      const target = deepLinkTarget(url);
      if (target === "shield") setTab("shield");
      if (target !== "swap") return;
      setTab("ledger");
      setShieldSwapPending(true);
    };
    void Linking.getInitialURL().then(open).catch(() => undefined);
    const subscription = Linking.addEventListener("url", (event) => open(event.url));
    // An iOS Shield extension cannot open the app, so its button posts a notification carrying the link.
    const stopNotificationLinks = onNotificationLink(open);
    return () => {
      subscription.remove();
      stopNotificationLinks();
    };
  }, []);

  return (
    <PaywallGateProvider>
      <View style={styles.root}>
        <ShieldHealthBanner />
        {/* Remounting on tab change replays the entrance: the tab switch animation. */}
        <Entrance key={tab} role="snappy" style={styles.screen}>
          {tab === "ledger" ? (
            <LedgerHomeScreen
              shieldSwapPending={shieldSwapPending}
              onShieldSwapHandled={() => setShieldSwapPending(false)}
            />
          ) : null}
          {tab === "shield" ? <ShieldTabScreen /> : null}
          {tab === "taper" ? <TaperTabScreen /> : null}
          {tab === "vault" ? <VaultTabScreen /> : null}
        </Entrance>
        <View style={[styles.bar, { backgroundColor: motion.surface.cardBackground }]} accessibilityRole="tablist">
          {TABS.map((item) => {
            const selected = item.id === tab;
            return (
              <Pressable
                key={item.id}
                testID={`tab-${item.id}`}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => {
                  haptic.tap();
                  setTab(item.id);
                }}
                style={styles.tab}
              >
                <View style={[styles.indicator, selected && { backgroundColor: Colors.accentTattva }]} />
                <Txt variant="caption" color={selected ? "accentTattva" : "textMuted"}>
                  {item.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>
    </PaywallGateProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1 },
  bar: { flexDirection: "row", borderTopWidth: 1, borderTopColor: Colors.surfaceBorder },
  tab: { flex: 1, alignItems: "center", gap: Spacing.sm, paddingBottom: Spacing.md },
  indicator: { height: 3, alignSelf: "stretch", marginHorizontal: Spacing.xl },
});
