const TEAL = "#00D4AA";
const VIOLET = "#8B5CF6";
const DARK_BG = "#0D1117";
const DARK_SURFACE = "#161B22";
const DARK_ELEVATED = "#21262D";
const DARK_BORDER = "#30363D";

export const AppColors = {
  teal: TEAL,
  violet: VIOLET,
  gradient: [TEAL, VIOLET] as const,

  dark: {
    bg: DARK_BG,
    surface: DARK_SURFACE,
    elevated: DARK_ELEVATED,
    border: DARK_BORDER,
    text: "#F0F6FC",
    textSecondary: "#8B949E",
    textMuted: "#484F58",
    tint: TEAL,
    tabIconDefault: "#484F58",
    tabIconSelected: TEAL,
    danger: "#F85149",
    success: "#3FB950",
    warning: "#D29922",
    inputBg: DARK_ELEVATED,
    placeholder: "#484F58",
    card: DARK_SURFACE,
    separator: DARK_BORDER,
  },

  light: {
    bg: "#FFFFFF",
    surface: "#F6F8FA",
    elevated: "#FFFFFF",
    border: "#D0D7DE",
    text: "#1F2328",
    textSecondary: "#656D76",
    textMuted: "#AFB8C1",
    tint: "#0969DA",
    tabIconDefault: "#AFB8C1",
    tabIconSelected: "#0969DA",
    danger: "#CF222E",
    success: "#1A7F37",
    warning: "#9A6700",
    inputBg: "#F6F8FA",
    placeholder: "#AFB8C1",
    card: "#FFFFFF",
    separator: "#D0D7DE",
  },
};

export default {
  light: {
    text: "#1F2328",
    background: "#FFFFFF",
    tint: "#0969DA",
    tabIconDefault: "#AFB8C1",
    tabIconSelected: "#0969DA",
  },
  dark: {
    text: "#F0F6FC",
    background: "#0D1117",
    tint: TEAL,
    tabIconDefault: "#484F58",
    tabIconSelected: TEAL,
  },
};
