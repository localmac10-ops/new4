import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { AppProvider, useApp } from "./src/shell/AppContext.tsx";
import { MainTabs } from "./src/shell/MainTabs.tsx";
import { MotionProvider } from "./src/shell/MotionProvider.tsx";
import { AppCopy } from "./src/core/copy/AppCopy.ts";
import { Colors } from "./src/core/tokens/Colors.ts";
import { Spacing } from "./src/core/tokens/Spacing.ts";
import { PrimaryButton } from "./src/core/ui/Buttons.tsx";
import { Txt } from "./src/core/ui/Txt.tsx";
import { Wordmark } from "./src/core/ui/Wordmark.tsx";
import { OnboardingNavigator } from "./src/features/onboarding/OnboardingNavigator.tsx";

function Splash() {
  return (
    <View style={styles.center}>
      <Wordmark size={48} />
    </View>
  );
}

function LoadError({ retry }: { readonly retry: () => void }) {
  return (
    <View style={styles.center}>
      <Wordmark />
      <Txt variant="title" center>
        {AppCopy.loadFailedTitle}
      </Txt>
      <Txt color="textSecondary" center>
        {AppCopy.loadFailedBody}
      </Txt>
      <PrimaryButton label={AppCopy.loadRetry} onPress={retry} />
    </View>
  );
}

/** Onboarding (ending in the paywall) until a purchase; the four tabs afterwards. */
function Routes() {
  const { mode } = useApp();
  return mode === "onboarding" ? <OnboardingNavigator /> : <MainTabs />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root}>
        <MotionProvider>
          <AppProvider renderLoading={() => <Splash />} renderLoadError={(retry) => <LoadError retry={retry} />}>
            <Routes />
          </AppProvider>
        </MotionProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bgObsidian },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: Spacing.lg, padding: Spacing.xxl },
});
