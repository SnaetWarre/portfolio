import * as stylex from "@stylexjs/stylex";
import { colorTokens, layoutTokens, typographyTokens } from "./tokens.stylex";

// Wide enough for the text column and the pallet scene side by side.
const wide = "@media (min-width: 72rem)";

const focusRing = {
  outline: {
    default: null,
    ":focus-visible": `2px solid ${colorTokens.foreground}`,
  },
  outlineOffset: {
    default: null,
    ":focus-visible": "2px",
  },
} as const;

// Only links are underlined. Headings never are, so nothing looks clickable
// that isn't.
const underline = {
  textDecorationLine: "underline",
  textDecorationThickness: "1px",
  textDecorationColor: {
    default: "color-mix(in srgb, currentColor 45%, transparent)",
    ":hover": "currentColor",
  },
  textUnderlineOffset: "4px",
} as const;

export const portfolioStyles = stylex.create({
  document: {},
  body: {
    margin: 0,
    minWidth: 320,
    backgroundColor: colorTokens.background,
    color: colorTokens.foreground,
    fontFamily: typographyTokens.bodyFont,
    fontSize: "0.875rem",
    lineHeight: 1.43,
    textRendering: "optimizeLegibility",
    WebkitFontSmoothing: "antialiased",
    textWrap: "pretty",
  },
  page: {
    maxWidth: "96rem",
    padding: `${layoutTokens.pageInset} ${layoutTokens.pageInset} 6rem`,
  },
  column: {
    maxWidth: layoutTokens.column,
  },

  // The first row of every page: a trail of links, and the theme button.
  topline: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: "0.5rem 1rem",
  },
  trail: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  trailSeparator: {
    padding: "0 0.6rem",
    color: colorTokens.mutedForeground,
  },
  trailCurrent: {
    color: colorTokens.mutedForeground,
  },
  link: {
    color: {
      default: colorTokens.text,
      ":hover": colorTokens.foreground,
    },
    ...underline,
    ...focusRing,
  },
  textButton: {
    padding: 0,
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    lineHeight: "inherit",
    cursor: "pointer",
  },
  // Square grey buttons, as on shadcn.com.
  button: {
    display: "inline-flex",
    alignItems: "center",
    height: "1.75rem",
    padding: "0 0.5rem",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: {
      default: colorTokens.controlBorder,
      ":hover": colorTokens.foreground,
    },
    borderRadius: 0,
    backgroundColor: {
      default: colorTokens.control,
      ":active": colorTokens.muted,
    },
    color: colorTokens.foreground,
    fontFamily: "inherit",
    fontSize: "0.875rem",
    lineHeight: 1,
    textDecorationLine: "none",
    whiteSpace: "nowrap",
    cursor: "pointer",
    ...focusRing,
  },
  buttonRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.5rem",
    marginTop: "1.25rem",
  },

  // Intro: a few short lines, then the longer paragraph.
  intro: {
    marginTop: "3.75rem",
  },
  introLine: {
    margin: 0,
    lineHeight: "1.75rem",
  },
  // The first line doubles as the page heading, in the same size as the rest.
  introHeading: {
    fontSize: "inherit",
    fontWeight: "inherit",
    textWrap: "balance",
  },
  paragraph: {
    margin: "1rem 0 0",
    color: colorTokens.text,
    lineHeight: 1.625,
  },

  section: {
    marginTop: "4.5rem",
  },
  sectionHeading: {
    margin: "0 0 0.75rem",
    color: colorTokens.accent,
    fontSize: "1rem",
    fontWeight: 500,
    lineHeight: "1.5rem",
    scrollMarginTop: "1.5rem",
  },

  // Home page: one column on small screens. On wide screens the text stays on
  // the left and the pallet scene sits on the right, beside every section.
  homeLayout: {
    maxWidth: { default: layoutTokens.column, [wide]: "none" },
    display: { default: "block", [wide]: "grid" },
    gridTemplateColumns: { default: null, [wide]: `minmax(0, ${layoutTokens.column}) minmax(0, 1fr)` },
    columnGap: { default: null, [wide]: "clamp(4rem, 8vw, 9rem)" },
    alignItems: "start",
  },
  scene: {
    marginBlockStart: { default: "3rem", [wide]: "2.5rem" },
    gridColumn: { default: null, [wide]: 2 },
    // One row per section of the home page.
    gridRow: { default: null, [wide]: "1 / span 6" },
    alignSelf: "stretch",
  },
  sceneSticky: {
    position: { default: null, [wide]: "sticky" },
    insetBlockStart: "1.5rem",
  },
  sceneCanvas: {
    display: "block",
    width: "100%",
    height: { default: "auto", [wide]: "clamp(26rem, calc(100vh - 15rem), 46rem)" },
    aspectRatio: { default: "1 / 0.92", [wide]: "auto" },
    maxHeight: { default: "30rem", [wide]: "none" },
    cursor: { default: "grab", ":active": "grabbing" },
    touchAction: "pan-y",
  },
  readout: {
    marginBlockStart: "0.5rem",
  },
  readoutStatus: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "0.25rem 1rem",
  },
  readoutHint: {
    color: colorTokens.mutedForeground,
  },
  pose: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.25rem 1.25rem",
    margin: "0.375rem 0 0",
    fontFamily: typographyTokens.monospaceFont,
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
    transition: "opacity 200ms ease-out",
  },
  poseItem: {
    display: "flex",
    gap: "0.5rem",
  },
  poseLabel: {
    color: colorTokens.mutedForeground,
  },
  poseValue: {
    margin: 0,
  },

  projectList: {
    display: "grid",
    gap: "1.75rem",
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  rowHeading: {
    margin: 0,
    fontSize: "0.875rem",
    fontWeight: 500,
    lineHeight: "1.25rem",
  },
  rowLink: {
    color: colorTokens.foreground,
    ...underline,
    ...focusRing,
  },
  rowRole: {
    margin: "0.125rem 0 0",
    color: colorTokens.mutedForeground,
  },
  rowText: {
    margin: "0.5rem 0 0",
    color: colorTokens.text,
    lineHeight: 1.625,
  },

  footnote: {
    marginTop: "4.5rem",
    color: colorTokens.mutedForeground,
  },

  // End of a project page: what to read next.
  pageEnd: {
    marginTop: "4.5rem",
  },
  pageEndLabel: {
    margin: "0 0 0.25rem",
    color: colorTokens.mutedForeground,
  },
  pageEndNext: {
    margin: "0 0 1.25rem",
    fontWeight: 500,
  },

  copyNotification: {
    position: "fixed",
    right: layoutTokens.pageInset,
    bottom: "1.5rem",
    zIndex: 20,
    maxWidth: `min(${layoutTokens.column}, calc(100% - 3rem))`,
    padding: "0.5rem 0.75rem",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colorTokens.border,
    backgroundColor: colorTokens.background,
    color: colorTokens.foreground,
    overflowWrap: "anywhere",
  },
  skipLink: {
    position: "fixed",
    zIndex: 30,
    top: "0.75rem",
    left: "0.75rem",
    transform: {
      default: "translateY(-200%)",
      ":focus": "none",
    },
    padding: "0.5rem 0.75rem",
    backgroundColor: colorTokens.foreground,
    color: colorTokens.background,
  },
  visuallyHidden: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  },
});
