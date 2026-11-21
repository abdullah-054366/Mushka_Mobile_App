import { View } from "react-native";
import { gradients } from "@/theme";

// غلاف تدرّج لوني يعتمد خاصية backgroundImage الأصلية في React Native 0.88.
export default function Gradient({ preset = "hero", value, style, children, ...props }) {
  return (
    <View {...props} style={[{ backgroundImage: value ?? gradients[preset] }, style]}>
      {children}
    </View>
  );
}
