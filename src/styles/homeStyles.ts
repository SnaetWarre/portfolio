import * as stylex from "@stylexjs/stylex";
import { colorTokens, layoutTokens } from "./tokens.stylex";

// A few words on the left, something that works on the right.
const wide = "@media (min-width: 64rem)";

export const homeStyles = stylex.create({
  // Only the sound and theme buttons. On a wide screen the drawings run past them.
  header: {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 3,
    display: "flex",
    justifyContent: "flex-end",
    padding: `1rem ${layoutTokens.pageInset}`,
    backgroundColor: { default: colorTokens.background, [wide]: "transparent" },
    pointerEvents: "none",
  },
  controls: {
    display: "flex",
    gap: "1.25rem",
    backgroundColor: colorTokens.background,
    boxShadow: `0 0 0 0.5rem ${colorTokens.background}`,
    pointerEvents: "auto",
  },

  main: {
    padding: `0 ${layoutTokens.pageInset} 4rem`,
    outline: "none",
    fontSize: "1rem",
    lineHeight: 1.6,
  },
  opening: {
    paddingBlock: { default: "2.5rem 1rem", [wide]: "clamp(2.5rem, 7svh, 5rem) 1rem" },
  },
  intro: {
    maxWidth: "42rem",
    margin: 0,
    fontSize: "1.125rem",
    lineHeight: 1.7,
    letterSpacing: "-0.01em",
  },
  // The page ends the way it began.
  ending: {
    paddingBlock: { default: "3.5rem 0", [wide]: "clamp(4rem, 11svh, 7rem) 0" },
  },
  smallPrint: {
    maxWidth: "42rem",
    margin: "3.5rem 0 0",
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
  },
  // For screen readers only.
  unseen: {
    position: "absolute",
    width: 1,
    height: 1,
    margin: 0,
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
  chapter: {
    display: "grid",
    gridTemplateColumns: { default: "minmax(0, 1fr)", [wide]: "17rem minmax(0, 1fr)" },
    gap: { default: "1.75rem", [wide]: "clamp(2.5rem, 5vw, 6rem)" },
    paddingBlock: { default: "3.5rem", [wide]: "clamp(4rem, 11svh, 7rem)" },
    scrollMarginBlockStart: "2rem",
  },
  about: {
    minWidth: 0,
  },
  demo: {
    minWidth: 0,
  },
  where: {
    margin: "1rem 0 0",
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
  },
  heading: {
    margin: 0,
    fontSize: "1.25rem",
    fontWeight: 500,
    lineHeight: 1.3,
    letterSpacing: "-0.02em",
    textWrap: "balance",
  },
  paragraph: {
    maxWidth: "40rem",
    margin: "0.75rem 0 0",
    color: colorTokens.text,
  },
  figure: {
    margin: 0,
    fontSize: "clamp(2.5rem, 5vw, 5rem)",
    fontWeight: 400,
    lineHeight: 1,
    letterSpacing: "-0.065em",
  },
  row: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "0.75rem 1.25rem",
    marginBlockStart: "1.5rem",
  },
  button: {
    height: "2.25rem",
    paddingInline: "0.875rem",
  },
  toggle: {
    height: "2.25rem",
    paddingInline: "0.875rem",
    borderColor: { default: "transparent", ":hover": colorTokens.controlBorder, ":is([aria-pressed=true])": colorTokens.foreground },
    backgroundColor: "transparent",
  },
  // What is happening, in one line. It keeps its height so nothing jumps.
  say: {
    minHeight: { default: "2lh", [wide]: "1lh" },
    margin: "0 0 1rem",
    color: colorTokens.text,
  },
  canvas: {
    display: "block",
    width: "100%",
    WebkitTouchCallout: "none",
  },
  pallet: {
    height: { default: "20rem", [wide]: "clamp(22rem, 58svh, 36rem)" },
    cursor: { default: "grab", ":active": "grabbing" },
    touchAction: "pan-y",
    userSelect: "none",
  },
  inspection: {
    height: { default: "13rem", [wide]: "clamp(19rem, 25vw, 26rem)" },
    userSelect: "none",
  },
  matching: {
    height: { default: "26rem", [wide]: "clamp(26rem, 34vw, 38rem)" },
    userSelect: "none",
  },
  fusion: {
    height: { default: "15rem", [wide]: "clamp(18rem, 22vw, 24rem)" },
    userSelect: "none",
  },
  labels: {
    height: { default: "9rem", [wide]: "19rem" },
  },

  readout: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "0.25rem 2rem",
    marginBlockStart: "0.75rem",
    fontVariantNumeric: "tabular-nums",
  },
  pose: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.25rem 1.5rem",
    margin: 0,
  },
  poseItem: {
    display: "flex",
    gap: "0.75rem",
    minWidth: "7.5rem",
  },
  poseLabel: {
    color: colorTokens.mutedForeground,
  },
  poseValue: {
    margin: 0,
  },
  hint: {
    marginInlineStart: "1.5rem",
    color: colorTokens.mutedForeground,
  },

  race: {
    margin: "2.5rem 0 -1rem",
    color: colorTokens.text,
  },
  bars: {
    display: "grid",
    gap: "0.75rem",
    margin: "2rem 0 0",
    fontSize: "0.875rem",
  },
  lane: {
    display: "flex",
    justifyContent: "space-between",
  },
  laneValue: {
    margin: 0,
    fontVariantNumeric: "tabular-nums",
  },
  bar: (width: string) => ({
    width,
    height: "0.625rem",
    marginBlockStart: "0.25rem",
    backgroundColor: colorTokens.mutedForeground,
    transformOrigin: "0 0",
  }),
  barMine: {
    backgroundColor: colorTokens.accent,
  },
  // The laptops load when you get close; this keeps their place.
  cluster: {
    minHeight: { default: "17rem", [wide]: "21rem", "@media (scripting: none)": 0 },
  },
});
