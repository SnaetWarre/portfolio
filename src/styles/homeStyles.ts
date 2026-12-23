import * as stylex from "@stylexjs/stylex";
import { colorTokens, layoutTokens } from "./tokens.stylex";

// Text on the left and the pallet on the right. Below this the pallet sits
// on top and each chapter slides up over it. Keep in step with scripts/pallet.ts.
const wide = "@media (min-width: 64rem)";
const noScript = "@media (scripting: none)";

export const homeStyles = stylex.create({
  header: {
    position: "fixed",
    insetBlockStart: 0,
    insetInline: 0,
    zIndex: 3,
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: "1rem",
    padding: `1rem ${layoutTokens.pageInset}`,
    backgroundColor: colorTokens.background,
  },
  name: {
    color: colorTokens.foreground,
    textDecorationLine: "none",
  },
  menu: {
    position: "relative",
    display: { default: "none", [wide]: "flex" },
    gap: "1.75rem",
  },
  menuLink: {
    color: { default: colorTokens.mutedForeground, ":hover": colorTokens.foreground, ":is([aria-current])": colorTokens.foreground },
    textDecorationLine: "none",
    outline: { default: null, ":focus-visible": `2px solid ${colorTokens.foreground}` },
    outlineOffset: "4px",
  },

  stage: {
    position: "fixed",
    insetBlockStart: 0,
    insetInline: 0,
    height: { default: "44svh", [wide]: "100svh" },
  },
  canvas: {
    display: "block",
    width: "100%",
    height: "100%",
    cursor: { default: "grab", ":active": "grabbing" },
    touchAction: "pan-y",
    userSelect: "none",
    WebkitTouchCallout: "none",
  },
  caption: {
    position: "absolute",
    insetInlineStart: { default: layoutTokens.pageInset, [wide]: "56%" },
    insetInlineEnd: layoutTokens.pageInset,
    insetBlockEnd: { default: "0.5rem", [wide]: "1.5rem" },
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "0 1.5rem",
    pointerEvents: "none",
  },
  hint: {
    color: colorTokens.mutedForeground,
  },

  // Drags and taps beside the text go through to the stage.
  main: {
    position: "relative",
    zIndex: 1,
    pointerEvents: "none",
    outline: "none",
  },
  chapter: {
    display: "flex",
    flexDirection: "column",
    justifyContent: { default: "flex-start", [wide]: "center" },
    boxSizing: "border-box",
    minHeight: { default: "100svh", [wide]: "130svh", [noScript]: 0 },
    paddingBlockStart: { default: "44svh", [wide]: 0, [noScript]: "4rem" },
    // A link to a chapter lands with its text in the middle of the screen.
    scrollMarginBlockStart: { default: 0, [wide]: "-15svh" },
  },
  opening: {
    minHeight: { default: "100svh", [wide]: "100svh", [noScript]: 0 },
  },
  text: {
    boxSizing: "border-box",
    flexGrow: { default: 1, [wide]: 0 },
    width: { default: "100%", [wide]: "50vw" },
    padding: { default: `1.75rem ${layoutTokens.pageInset} 5rem`, [wide]: `0 0 0 ${layoutTokens.pageInset}` },
    backgroundColor: { default: colorTokens.background, [wide]: "transparent" },
    fontSize: { default: "1rem", [wide]: "1.0625rem" },
    lineHeight: 1.6,
    pointerEvents: "auto",
  },

  title: {
    margin: 0,
    fontSize: "clamp(1.875rem, 3.9vw, 4.25rem)",
    fontWeight: 500,
    lineHeight: 1.12,
    letterSpacing: "-0.04em",
    textWrap: "balance",
  },
  where: {
    margin: "0 0 1rem",
    color: colorTokens.accent,
    fontSize: "0.875rem",
    fontWeight: 500,
  },
  heading: {
    margin: 0,
    fontSize: "clamp(1.375rem, 2.2vw, 2.25rem)",
    fontWeight: 500,
    lineHeight: 1.2,
    letterSpacing: "-0.03em",
    textWrap: "balance",
  },
  figure: {
    display: "block",
    marginBlockEnd: "1.25rem",
    marginInlineStart: "-0.04em",
    fontSize: "clamp(4.5rem, min(11vw, 18svh), 12rem)",
    fontWeight: 400,
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1.08,
    letterSpacing: "-0.07em",
    whiteSpace: "nowrap",
  },
  paragraph: {
    maxWidth: "34rem",
    margin: "1.25rem 0 0",
    color: colorTokens.text,
  },
  small: {
    maxWidth: "34rem",
    margin: "1.25rem 0 0",
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
  },
  row: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "0.75rem 1.25rem",
    marginBlockStart: "1.75rem",
  },
  button: {
    height: "2.25rem",
    paddingInline: "0.875rem",
  },
  mail: {
    display: "inline-block",
    marginBlockStart: "1rem",
    fontSize: "clamp(1.125rem, 2.6vw, 2.5rem)",
    letterSpacing: "-0.04em",
  },

  // The pick pose, large, in the place where other chapters have a number.
  pose: {
    display: "grid",
    gridTemplateColumns: "repeat(2, max-content)",
    gap: "0.5rem clamp(0.5rem, 5vw, 2.5rem)",
    margin: "0 0 1.75rem",
    fontVariantNumeric: "tabular-nums",
  },
  poseItem: {
    display: "grid",
    gridTemplateColumns: "2rem 7.5ch",
    alignItems: "baseline",
    fontSize: "clamp(1.25rem, 2.7vw, 2.75rem)",
    lineHeight: 1.15,
    letterSpacing: "-0.04em",
  },
  poseLabel: {
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
    letterSpacing: 0,
  },
  poseValue: {
    margin: 0,
  },

  bars: {
    display: "grid",
    gap: "0.75rem",
    maxWidth: "34rem",
    margin: "1.75rem 0 0",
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
    height: "0.5rem",
    marginBlockStart: "0.25rem",
    backgroundColor: colorTokens.mutedForeground,
    transformOrigin: "0 0",
  }),
  barMine: {
    backgroundColor: colorTokens.accent,
  },
  // The laptops load when you get close; this keeps their place.
  cluster: {
    maxWidth: "34rem",
    minHeight: { default: "17rem", [noScript]: 0 },
    marginBlockStart: "1.75rem",
  },
});
