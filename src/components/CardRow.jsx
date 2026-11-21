import { Children, isValidElement } from "react";
import { ScrollView, View } from "react-native";
import { makeStyles } from "@/lib/appearance";
import { spacing } from "@/theme";


export default function CardRow({ children, itemWidth = 190, gutter = spacing.lg, style }) {
  const styles = useStyles();
  const items = Children.toArray(children).filter(isValidElement);
  if (!items.length) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginHorizontal: -gutter }, style]}
      contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
    >
      {items.map((child, index) => (
        <View key={child.key ?? index} style={{ width: itemWidth }}>
          {child}
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles(() => ({
  content: { gap: spacing.md, alignItems: "stretch" },
}));
