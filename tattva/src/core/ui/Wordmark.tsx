import { Text } from "react-native";

import { Colors } from "../tokens/Colors.ts";
import { Typography } from "../tokens/Typography.ts";

/** The brand mark: geometric Latin "Ta" joined to heavy Devanagari "त्त्व". Never rendered as plain "Tattva" in-app. */
export function Wordmark({ size = Typography.wordmark.fontSize }: { readonly size?: number }) {
  return (
    <Text
      accessibilityLabel="Tattva"
      style={[Typography.wordmark, { fontSize: size, lineHeight: Math.round(size * 1.3), color: Colors.textPrimary }]}
    >
      Ta<Text style={{ color: Colors.accentTattva }}>त्त्व</Text>
    </Text>
  );
}
