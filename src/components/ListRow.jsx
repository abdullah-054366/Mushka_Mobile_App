import { Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

export default function ListRow({
  icon,
  iconColor,
  title,
  subtitle,
  right,
  onPress,
  danger = false,
  showChevron = true,
}) {
  const colors = useColors();
  const styles = useStyles();
  const content = (
    <>
      {icon ? (
        <View style={[styles.icon, danger && { backgroundColor: colors.rose50 }]}>
          <Icon name={icon} size={19} color={danger ? colors.rose700 : (iconColor ?? colors.primaryText)} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText variant="bodyBold" color={danger ? colors.rose700 : colors.slate800}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.slate400} numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
      {onPress && showChevron ? <Icon name="chevronForward" size={15} color={colors.slate300} /> : null}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.emerald50 }]}
    >
      {content}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 14, paddingHorizontal: spacing.xl },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.lg,
    backgroundColor: colors.emerald50,
    alignItems: "center",
    justifyContent: "center",
  },
}));
