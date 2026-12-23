import * as stylex from "@stylexjs/stylex";
import { colorTokens, layoutTokens } from "./tokens.stylex";

// A few words on the left, something that works on the right.
const wide = "@media (min-width: 64rem)";

export const homeStyles = stylex.create({
  header: {
    position: "sticky",
    insetBlockStart: 0,
    zIndex: 3,
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 1fr) auto",
      // The columns of the chapters below, so the menu starts where the drawings do.
      [wide]: "17rem minmax(0, 1fr) auto",
    },
    alignItems: "baseline",
    gap: { default: "1rem", [wide]: "clamp(2.5rem, 5vw, 6rem)" },
    padding: `1rem ${layoutTokens.pageInset}`,
    borderWidth: "0 0 1px",
    borderStyle: "solid",
    borderColor: colorTokens.border,
    backgroundColor: colorTokens.background,
  },
  name: {
    justifySelf: "start",
    color: colorTokens.foreground,
    textDecorationLine: "none",
  },
  controls: {
    display: "flex",
    gap: "1.25rem",
  },
  // For screen readers and search engines; the name is already in the header.
  unseen: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
  menu: {
    position: "relative",
    display: { default: "none", [wide]: "flex" },
    gap: "clamp(0.75rem, 3.2vw - 1.4rem, 1.75rem)",
  },
  menuLink: {
    color: { default: colorTokens.mutedForeground, ":hover": colorTokens.foreground, ":is([aria-current])": colorTokens.foreground },
    textDecorationLine: "none",
    outline: { default: null, ":focus-visible": `2px solid ${colorTokens.foreground}` },
    outlineOffset: "4px",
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
  lead: {
    margin: 0,
    fontSize: "1.25rem",
    lineHeight: 1.3,
    letterSpacing: "-0.02em",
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
