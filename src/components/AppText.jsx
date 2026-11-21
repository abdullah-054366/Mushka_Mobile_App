import { Text } from "react-native";
import { useAppearance } from "@/lib/appearance";
import { fonts } from "@/theme";

// مقاسات Tailwind نفسها المستخدمة في الويب، بارتفاعات سطرها نفسها:
// text-xs 12/16 · text-sm 14/20 · text-base 16/24 · text-2xl 24/32 · text-3xl 30/36.
// نرفع الصغيرة قليلاً فقط لأن العربية تحتاج مساحة للتشكيل والنزلات،
// فارتفاع سطر أقصر من ذلك يقصّ الحروف على أندرويد.
const VARIANTS = {
  display: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 38 }, // text-3xl font-extrabold
  title: { fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 32 }, // text-2xl font-extrabold
  heading: { fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 24 }, // text-base font-extrabold
  subheading: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 }, // text-sm
  bodyBold: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 }, // text-sm font-semibold
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 }, // text-xs
  captionBold: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 17 }, // text-xs font-bold
  micro: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16 },
  stat: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 38 }, // text-3xl font-extrabold
};

export default function AppText({ variant = "body", color, style, children, ...props }) {
  const { scale, colors } = useAppearance();
  const base = VARIANTS[variant] ?? VARIANTS.body;
  const sized =
    scale === 1
      ? base
      : { ...base, fontSize: Math.round(base.fontSize * scale), lineHeight: Math.round(base.lineHeight * scale) };

  return (
    <Text {...props} style={[sized, { color: color ?? colors.text }, style]}>
      {children}
    </Text>
  );
}
