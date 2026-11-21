import { View } from "react-native";
import AppText from "@/components/AppText";
import { useColors } from "@/lib/appearance";
import { fonts } from "@/theme";

// مطابق للويب: rounded-full bg-emerald-50 font-extrabold text-emerald-800
export default function Avatar({ name, size = 40, tone = "soft" }) {
  const colors = useColors();
  const solid = tone === "solid";
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: solid ? colors.primary : colors.emerald50,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <AppText
        style={{ fontFamily: fonts.extrabold, fontSize: size * 0.36, lineHeight: size * 0.7 }}
        color={solid ? colors.onPrimary : colors.primaryText}
      >
        {String(name || "؟").trim().slice(0, 1)}
      </AppText>
    </View>
  );
}
