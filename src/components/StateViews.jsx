import { ActivityIndicator, View } from "react-native";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

export function LoadingView({ label = "جارٍ التحميل…", style }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.center, style]}>
      <ActivityIndicator color={colors.primaryText} size="large" />
      <AppText variant="body" color={colors.slate400}>
        {label}
      </AppText>
    </View>
  );
}

export function ErrorState({ message, onRetry, style }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.center, style]}>
      <AppText variant="body" color={colors.rose700} style={styles.text}>
        {message}
      </AppText>
      {onRetry ? <Button title="إعادة المحاولة" icon="refresh" size="sm" onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyState({ icon = "info", title, message, action, style }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.center, style]}>
      <View style={styles.iconWrap}>
        <Icon name={icon} size={26} color={colors.primaryText} />
      </View>
      {title ? (
        <AppText variant="heading" style={styles.text}>
          {title}
        </AppText>
      ) : null}
      {message ? (
        <AppText variant="body" color={colors.slate400} style={styles.text}>
          {message}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  center: { alignItems: "center", justifyContent: "center", gap: spacing.md, paddingVertical: 40, paddingHorizontal: spacing.xxl },
  text: { textAlign: "center" },
  iconWrap: { width: 56, height: 56, borderRadius: radius.xl, backgroundColor: colors.emerald50, alignItems: "center", justifyContent: "center" },
}));
