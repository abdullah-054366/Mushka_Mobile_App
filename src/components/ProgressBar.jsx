import { View } from "react-native";
import { makeStyles, useColors } from "@/lib/appearance";


// مطابق للويب: h-2 rounded-full bg-slate-100 مع تعبئة bg-emerald-700
export default function ProgressBar({ value = 0, height = 8, tone = "primary", style }) {
  const colors = useColors();
  const styles = useStyles();
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const fill = tone === "gold" ? colors.sky500 : tone === "danger" ? colors.rose600 : colors.emerald700;
  return (
    <View
      style={[styles.track, { height, borderRadius: height }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: pct, min: 0, max: 100 }}
    >
      <View style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: fill }} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  track: { backgroundColor: colors.slate100, overflow: "hidden", width: "100%" },
}));
