import { View } from "react-native";
import AppText from "@/components/AppText";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

// ثابت لا من colors: الترويسة داكنة في الوضعين، وdarkPalette لا يُعرّف amber100.
const ACCENT = "#FEF3C7";

/**
 * رقم ومسمّاه في مربّع شبه شفاف، للترويسات الخضراء.
 * accent للرقم الذي يستدعي عملاً (غياب، تأخّر عن الخطة).
 */
export default function StatTile({ label, value, accent = false }) {
  const colors = useColors();
  const styles = useStyles();
  // رقمٌ يسع سطراً بحجم كبير؛ ونصّ مثل «صفحة وثلث» لا يسعه فيُقصّ.
  // فالنصّ يأخذ حجماً أصغر وسطرين، والمربّعات تتساوى بأطولها.
  const isNumber = typeof value === "number" || /^[\d\u0660-\u0669]+\u066a?$/.test(String(value ?? ""));
  return (
    <View style={styles.tile}>
      <AppText
        variant={isNumber ? "subheading" : "captionBold"}
        color={accent ? ACCENT : colors.onPrimary}
        numberOfLines={isNumber ? 1 : 2}
      >
        {value}
      </AppText>
      <AppText variant="micro" color={colors.emerald100} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

/** صفّ مربّعات متساوية العرض. */
export function StatTileRow({ children }) {
  const styles = useStyles();
  return <View style={styles.row}>{children}</View>;
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: "row", gap: spacing.sm },
  tile: {
    flex: 1,
    minWidth: 0,
    gap: 1,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
}));
