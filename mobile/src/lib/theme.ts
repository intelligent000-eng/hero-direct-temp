export const COLORS = {
  canvas: "#fafaf8",
  card: "#ffffff",
  inkPrimary: "#0f172a",
  inkSecondary: "#475569",
  inkMuted: "#64748b",
  border: "#e2e8f0",
  borderSoft: "#f1f5f9",
  emerald: "#059669",
  emeraldDark: "#047857",
  emeraldBg: "#ecfdf5",
  emeraldBorder: "#a7f3d0",
  orange: "#ea580c",
  orangeBg: "#fff7ed",
  orangeBorder: "#fed7aa",
  slateDark: "#0f172a",
  slateSoft: "#f8fafc",
  red: "#dc2626",
  redBg: "#fef2f2",
  redBorder: "#fecaca",
  white: "#ffffff",
} as const;

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://www.hero-direct.ca";
