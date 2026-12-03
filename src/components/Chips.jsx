import { Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius } from "@/theme";

// مطابق لأزرار الاختيار في الويب (chipClass في MemorizationReview):
// نشط: border-emerald-800 bg-emerald-800 text-white، غير نشط: border-slate-200 bg-white text-slate-600
export default function Chips({ options, value, onChange, columns = 2, size = "md", variant = "chips", style }) {
  const colors = useColors();
  const styles = useStyles();
  const segmented = variant === "segmented";

  // مفتاح مجزّأ: مسار رمادي واحد، والخيار النشط لوح أخضر داخله.
  if (segmented) {
    return (
      <View style={[styles.track, style]} accessibilityRole="radiogroup">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={o.label}
              style={[styles.segment, { minHeight: size === "sm" ? 36 : 40 }, active && styles.segmentActive]}
            >
              {/* يصغّر الخط قليلاً عند الحاجة حتى يظهر النص كاملاً بدل قصّه بنقاط (…) */}
              <AppText
                style={{ fontFamily: fonts.bold, fontSize: size === "sm" ? 12 : 14, textAlign: "center" }}
                color={active ? colors.onPrimary : colors.slate600}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {o.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, style]} accessibilityRole="radiogroup">
      {options.map((o) => {
        const active = o.value === value;
        const activeBg = o.color ?? colors.primary;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={o.label}
            style={({ pressed }) => [
              styles.chip,
              { width: `${100 / columns - 2}%`, minHeight: size === "sm" ? 38 : 46 },
              active
                ? { backgroundColor: activeBg, borderColor: activeBg }
                : pressed && { backgroundColor: colors.emerald50 },
            ]}
          >
            <AppText
              style={{ fontFamily: fonts.bold, fontSize: size === "sm" ? 12 : 14 }}
              color={active ? colors.onPrimary : o.color ?? colors.slate600}
              numberOfLines={1}
            >
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "space-between" },
  track: { flexDirection: "row", gap: 4, backgroundColor: colors.slate100, padding: 4, borderRadius: radius.lg },
  segment: { flex: 1, minWidth: 0, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  segmentActive: { backgroundColor: colors.primary },
  chip: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
}));
