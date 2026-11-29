import { api } from "@/api/client";

// أفضل خمسة في كل حلقة. النطاق يُفرض في الخادم: المعلّم حلقاته والطالب حلقته.
export const getLeaderboard = async (period = "lastWeek", halaqaId) =>
  (await api.get("Leaderboard", { params: { period, halaqaId } })).data;
