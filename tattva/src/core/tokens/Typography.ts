export const FontFamilies = {
  displayLatin: "SFProRounded-Bold",
  displayAndroid: "DMSans-Bold",
  devanagari: "NotoSansDevanagari-Bold",
  body: "System",
  mono: "SFMono-Medium",
} as const;

export const Typography = {
  wordmark: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800" as const,
    letterSpacing: -0.6,
  },
  heroMetric: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: "800" as const,
    fontVariant: ["tabular-nums" as const],
  },
  headline: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "700" as const,
    letterSpacing: -0.3,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700" as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "400" as const,
  },
  bodyBold: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600" as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500" as const,
  },
  receiptMono: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600" as const,
    fontVariant: ["tabular-nums" as const],
  },
} as const;
