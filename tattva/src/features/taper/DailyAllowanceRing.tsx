import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { TaperCopy } from "../../core/copy/TaperCopy.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Txt } from "../../core/ui/Txt.tsx";

const SIZE = 200;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Today's use against today's ceiling. Turns red once the ceiling is passed. */
export function DailyAllowanceRing({ used, allowance }: { readonly used: number; readonly allowance: number }) {
  const over = used > allowance;
  const fraction = allowance <= 0 ? (used > 0 ? 1 : 0) : Math.min(1, used / allowance);
  const color = over ? Colors.accentBurned : Colors.accentReclaimed;
  return (
    <View style={styles.host} testID="allowance-ring">
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={Colors.surfaceBorder} strokeWidth={STROKE} fill="none" />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${CIRCUMFERENCE * fraction} ${CIRCUMFERENCE}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Txt variant="title" color={over ? "accentBurned" : "textPrimary"} testID="allowance-line">
          {TaperCopy.allowanceLine(used, allowance)}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignSelf: "center", width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  center: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
});
