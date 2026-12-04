import * as stylex from "@stylexjs/stylex";
import { colorTokens, layoutTokens, typographyTokens } from "./tokens.stylex";

// Wide enough for text on the left and the pallet scene on the right.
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
    fontSize: "0.9375rem",
    lineHeight: 1.6,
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
    fontSize: "0.875rem",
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
  // Square outline buttons. The main action is filled.
  button: {
    display: "inline-flex",
    alignItems: "center",
    height: "2.125rem",
    padding: "0 0.875rem",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: {
      default: colorTokens.controlBorder,
      "@media (hover: hover) and (pointer: fine)": {
        default: colorTokens.controlBorder,
        ":hover": colorTokens.foreground,
      },
    },
    borderRadius: 0,
    backgroundColor: {
      default: "transparent",
      ":active": colorTokens.muted,
    },
    color: colorTokens.foreground,
    fontFamily: "inherit",
    fontSize: "0.875rem",
    fontWeight: 500,
    lineHeight: 1,
    textDecorationLine: "none",
    whiteSpace: "nowrap",
    cursor: "pointer",
    ...focusRing,
  },
  buttonPrimary: {
    borderColor: colorTokens.foreground,
    backgroundColor: {
      default: colorTokens.foreground,
      ":active": colorTokens.text,
    },
    color: colorTokens.background,
    opacity: {
      default: 1,
      "@media (hover: hover) and (pointer: fine)": {
        default: 1,
        ":hover": 0.85,
      },
    },
  },
  buttonRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.5rem",
    marginTop: "1.75rem",
  },

  intro: {
    marginTop: "clamp(3.5rem, 9vw, 6.5rem)",
  },
  introLine: {
    margin: 0,
    color: colorTokens.text,
    fontSize: "1rem",
    lineHeight: 1.65,
  },
  // The heading on every page. The home page sets it larger.
  pageHeading: {
    margin: 0,
    color: colorTokens.foreground,
    fontSize: "clamp(1.75rem, 1.35rem + 1.25vw, 2.25rem)",
    fontWeight: 500,
    letterSpacing: "-0.03em",
    lineHeight: 1.1,
    textWrap: "balance",
  },
  heroHeading: {
    fontSize: "clamp(2rem, 1.35rem + 2vw, 2.875rem)",
    lineHeight: 1.06,
  },
  // The space between a page heading and the text under it.
  afterHeading: {
    marginTop: "1.5rem",
  },

  section: {
    marginTop: "5.5rem",
  },
  sectionHeading: {
    margin: "0 0 1.25rem",
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
    fontWeight: 400,
    lineHeight: "1.5rem",
    scrollMarginTop: "1.5rem",
  },

  // Home page: one column on small screens. On wide screens the text stays on
  // the left and the pallet scene sits on the right, beside every section.
  homeLayout: {
    display: { default: "block", [wide]: "grid" },
    gridTemplateColumns: { default: null, [wide]: `minmax(0, ${layoutTokens.column}) minmax(0, 1fr)` },
    columnGap: { default: null, [wide]: "clamp(4rem, 8vw, 9rem)" },
    alignItems: "start",
  },
  scene: {
    marginBlockStart: { default: "3rem", [wide]: "clamp(2rem, 7vw, 5rem)" },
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
    height: { default: "auto", [wide]: "clamp(26rem, calc(100vh - 17rem), 46rem)" },
    aspectRatio: { default: "1 / 0.92", [wide]: "auto" },
    maxHeight: { default: "30rem", [wide]: "none" },
    cursor: { default: "grab", ":active": "grabbing" },
    touchAction: "pan-y",
  },
  readout: {
    marginBlockStart: "0.5rem",
    fontSize: "0.875rem",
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
    gap: "2.25rem",
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  rowHeading: {
    margin: 0,
    fontSize: "inherit",
    fontWeight: 500,
    lineHeight: 1.4,
  },
  rowLink: {
    color: colorTokens.foreground,
    ...underline,
    ...focusRing,
  },
  rowRole: {
    margin: "0.125rem 0 0",
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
  },
  rowText: {
    margin: "0.5rem 0 0",
    color: colorTokens.text,
  },

  footnote: {
    marginTop: "5rem",
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
  },

  // End of a project page: what to read next.
  pageEnd: {
    marginTop: "5.5rem",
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
