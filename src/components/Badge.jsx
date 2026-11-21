import { View } from "react-native";
import AppText from "@/components/AppText";
import { makeTokens } from "@/lib/appearance";
import { radius } from "@/theme";

// مطابق للويب: rounded-full px-3 py-1 text-xs font-bold
const useTones = makeTokens((colors) => ({
  green: [colors.emerald50, colors.success],
  slate: [colors.slate100, colors.slate500],
  rose: [colors.rose50, colors.danger],
  amber: [colors.amber50, colors.warning],
  sky: [colors.sky50, colors.sky800],
  gold: [colors.emerald50, colors.primaryText],
  solid: [colors.primary, colors.onPrimary],
}));

export default function Badge({ label, tone = "green", style }) {
  const TONES = useTones();
  const [bg, fg] = TONES[tone] ?? TONES.green;
  return (
    <View
      style={[
        { backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 3, alignSelf: "flex-start" },
        style,
      ]}
    >
      <AppText variant="captionBold" color={fg}>
        {label}
      </AppText>
    </View>
  );
}
