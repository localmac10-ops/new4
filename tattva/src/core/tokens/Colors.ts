export const Colors = {
  bgObsidian: "#0A0A0C",
  bgElevated: "#141418",
  bgModalSolid: "#141418F2",
  surfaceBorder: "#24242C",
  surfaceHighlight: "#2C2C36",

  accentBurned: "#E63F2F",
  accentBurnedMuted: "#3A1614",
  accentReclaimed: "#22C55E",
  accentReclaimedMuted: "#102B1B",
  accentTattva: "#F59E0B",
  accentTattvaMuted: "#33240B",

  textPrimary: "#FFFFFF",
  textSecondary: "#A1A1AA",
  textMuted: "#71717A",
  textOnAccent: "#0A0A0C",
} as const;

export type ColorToken = keyof typeof Colors;
