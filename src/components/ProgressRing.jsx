import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import AppText from "@/components/AppText";
import { useColors } from "@/lib/appearance";

const RADIUS = 38;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// ثابت لا من colors: الترويسة داكنة في الوضعين، وdarkPalette لا يُعرّف emerald200
// فلو قرأناه منه لاختفى القوس ليلاً.
const ARC = "#A7F3D0";

/**
 * حلقة نسبة الإنجاز على خلفية داكنة. الرقم في وسطها، فلا يُقدَّر القوس بالعين.
 * القوس يبدأ من الأعلى (دوران −90°) ويمضي في اتجاه عقارب الساعة.
 */
export default function ProgressRing({ percent, size = 92, label = "الإنجاز" }) {
  const colors = useColors();
  // percent = null يعني «لا نعرف»: شرطة بلا قوس. رقمٌ محسوب على مقام مجهول
  // أسوأ من لا رقم، لأنّ القارئ يصدّقه.
  const known = Number.isFinite(Number(percent)) && percent !== null;
  const safe = known ? Math.max(0, Math.min(100, Number(percent))) : 0;

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={known ? `${label} ${safe} في المئة` : `${label} غير متاح`}
    >
      <Svg width={size} height={size} viewBox="0 0 92 92">
        <Circle cx="46" cy="46" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={9} />
        <Circle
          cx="46"
          cy="46"
          r={RADIUS}
          fill="none"
          stroke={ARC}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={known ? CIRCUMFERENCE * (1 - safe / 100) : CIRCUMFERENCE}
          transform="rotate(-90 46 46)"
        />
      </Svg>
      <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" }}>
        <AppText variant="heading" color={colors.onPrimary} style={{ fontSize: 20, lineHeight: 24 }}>
          {known ? `${safe}٪` : "—"}
        </AppText>
        <AppText variant="micro" color={colors.emerald100}>
          {label}
        </AppText>
      </View>
    </View>
  );
}
