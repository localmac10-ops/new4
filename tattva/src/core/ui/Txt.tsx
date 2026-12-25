import type { ReactNode } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";

import { Colors, type ColorToken } from "../tokens/Colors.ts";
import { Typography } from "../tokens/Typography.ts";

export type TextVariant = keyof typeof Typography;

interface TxtProps {
  readonly variant?: TextVariant;
  readonly color?: ColorToken;
  readonly center?: boolean;
  readonly style?: StyleProp<TextStyle>;
  readonly children: ReactNode;
  readonly numberOfLines?: number;
  readonly testID?: string | undefined;
}

export function Txt({ variant = "body", color = "textPrimary", center = false, style, children, numberOfLines, testID }: TxtProps) {
  return (
    <Text
      {...(testID === undefined ? {} : { testID })}
      {...(numberOfLines === undefined ? {} : { numberOfLines })}
      style={[Typography[variant], { color: Colors[color] }, center && { textAlign: "center" }, style]}
    >
      {children}
    </Text>
  );
}
