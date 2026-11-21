import { Pressable, TextInput, View } from "react-native";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius } from "@/theme";

// مطابق لحقل البحث في الويب: rounded-xl bg-slate-50 px-3 text-slate-400
export default function SearchBar({ value, onChangeText, placeholder = "بحث…", style }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.box, style]}>
      <Icon name="search" size={18} color={colors.slate400} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.slate400}
        style={styles.input}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={placeholder}
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={10} accessibilityRole="button" accessibilityLabel="مسح البحث">
          <Icon name="close" size={16} color={colors.slate400} />
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.slate50,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.slate700, paddingVertical: 8 },
}));
