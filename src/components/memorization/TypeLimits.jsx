import { Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

/**
 * اختيار النوع وعرض الحدّ اليومي في صفّ واحد.
 * دمجُهما مقصود: النوع والحدّ المتبقي له معلومة واحدة، وفصلهما تكرار.
 */
export default function TypeLimits({ types, value, onChange, limits, usage }) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {types.map((type) => {
        const active = type.value === value;
        const max = limits[type.value];
        const used = usage ? (type.value === "حفظ" ? usage.memorizationCount : usage.reviewCount) : null;
        const full = used !== null && used >= max;
        const tone = full ? colors.warning : colors.success;

        return (
          <Pressable
            key={type.value}
            onPress={() => onChange(type.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={`${type.label}${used === null ? "" : `، المسجَّل ${used} من ${max}`}`}
            style={[
              styles.pill,
              { backgroundColor: full ? colors.warningSoft : colors.emerald50 },
              active && { borderColor: tone },
            ]}
          >
            <AppText variant="captionBold" color={tone} numberOfLines={1}>
              {type.value}
              {used === null ? "" : `  ${used} من ${max}`}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", gap: spacing.sm },
  pill: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
}));
