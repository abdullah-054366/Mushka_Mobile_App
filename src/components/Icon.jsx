import { SymbolView } from "expo-symbols";
import { useColors } from "@/lib/appearance";

// أسماء دلالية موحّدة: رمز SF على iOS ورمز Material على Android.
const ICONS = {
  home: ["house.fill", "home"],
  book: ["book.fill", "menu_book"],
  center: ["building.2.fill", "apartment"],
  shield: ["person.badge.key.fill", "admin_panel_settings"],
  groups: ["person.3.fill", "groups"],
  person: ["person.fill", "person"],
  student: ["graduationcap.fill", "school"],
  memorize: ["square.and.pencil", "edit_note"],
  attendance: ["calendar.badge.checkmark", "event_available"],
  plan: ["list.clipboard", "assignment"],
  record: ["doc.text", "description"],
  history: ["clock.arrow.circlepath", "history"],
  settings: ["gearshape.fill", "settings"],
  logout: ["rectangle.portrait.and.arrow.right", "logout"],
  eye: ["eye", "visibility"],
  eyeOff: ["eye.slash", "visibility_off"],
  mail: ["envelope", "mail"],
  lock: ["lock", "lock"],
  phone: ["phone", "call"],
  key: ["key", "key"],
  badge: ["person.text.rectangle", "badge"],
  personAdd: ["person.badge.plus", "person_add"],
  chevronBack: ["chevron.right", "chevron_right"],
  chevronForward: ["chevron.left", "chevron_left"],
  chevronDown: ["chevron.down", "keyboard_arrow_down"],
  plus: ["plus", "add"],
  megaphone: ["megaphone", "campaign"],
  trash: ["trash", "delete"],
  edit: ["pencil", "edit"],
  search: ["magnifyingglass", "search"],
  close: ["xmark", "close"],
  check: ["checkmark", "check"],
  checkCircle: ["checkmark.circle.fill", "check_circle"],
  error: ["exclamationmark.circle", "error"],
  refresh: ["arrow.clockwise", "refresh"],
  download: ["square.and.arrow.down", "download"],
  more: ["ellipsis", "more_horiz"],
  calendar: ["calendar", "calendar_month"],
  trend: ["chart.line.uptrend.xyaxis", "trending_up"],
  chart: ["chart.bar", "bar_chart"],
  star: ["star.fill", "star"],
  info: ["info.circle", "info"],
  filter: ["line.3.horizontal.decrease", "filter_list"],
  share: ["square.and.arrow.up", "share"],
  block: ["nosign", "block"],
};

export default function Icon({ name, size = 22, color, style }) {
  const colors = useColors();
  const [ios, android] = ICONS[name] ?? ICONS.info;
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      size={size}
      tintColor={color ?? colors.text}
      style={style}
      resizeMode="scaleAspectFit"
    />
  );
}
