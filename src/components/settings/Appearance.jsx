import { View } from "react-native";
import AppText from "@/components/AppText";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import { FONT_SCALES, THEMES, useAppearance, useColors } from "@/lib/appearance";
import { spacing } from "@/theme";

export default function Appearance() {
  const colors = useColors();
  const { size, setSize, theme, setTheme } = useAppearance();

  return (
    <View style={{ gap: spacing.lg }}>
      <Card title="المظهر" hint="يُحفظ على هذا الجهاز. «تلقائي» يتبع إعداد الهاتف." icon="settings">
        <Chips
          options={THEMES.map((t) => ({ value: t.value, label: t.label }))}
          value={theme}
          onChange={setTheme}
          columns={3}
          size="sm"
        />
      </Card>

      <Card title="حجم الخط" hint="يُطبَّق على التطبيق كله ويُحفظ على هذا الجهاز." icon="edit">
      <View style={{ gap: spacing.md }}>
        <Chips
          options={FONT_SCALES.map((f) => ({ value: f.value, label: f.label }))}
          value={size}
          onChange={setSize}
          columns={4}
          size="sm"
        />
        <View style={{ gap: 4 }}>
          <AppText variant="micro" color={colors.textMuted}>
            معاينة
          </AppText>
          <AppText variant="title">﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾</AppText>
          <AppText variant="body" color={colors.textMuted}>
            هكذا سيظهر النص في التطبيق بالحجم المختار.
          </AppText>
        </View>
      </View>
      </Card>
    </View>
  );
}
