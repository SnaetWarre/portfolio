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
  // Keeps the whole home list in view on a laptop.
  homePage: {
    paddingBlock: { default: null, [wide]: "clamp(1.5rem, 7vh, 6rem) 1.5rem" },
  },
  column: {
    maxWidth: layoutTokens.column,
  },

  // The first row of every page: a trail of links, and the theme button.
  topline: {
    position: "relative",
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
    // Down at once, back up on the spring.
    transform: { default: null, ":active": "translateY(2px)" },
    transition: "transform 240ms var(--settle)",
    transitionDuration: { default: null, ":active": "0s" },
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

  sectionHeading: {
    margin: { default: "0 0 0.75rem", [wide]: 0 },
    color: colorTokens.accent,
    fontSize: { default: "1rem", [wide]: "inherit" },
    fontWeight: 500,
    lineHeight: { default: "1.5rem", [wide]: "1.75rem" },
    // On small screens the pallet covers the top of the page.
    scrollMarginTop: { default: "calc(34svh + 5rem)", [wide]: "1.5rem" },
  },

  // Home page. On wide screens it is one screen: the list on the left, the
  // pallet on the right, and the chosen entry's text below the pallet (see
  // interaction.css). On small screens the pallet stays on top while the
  // entries scroll past under it.
  homeLayout: {
    position: "relative",
    maxWidth: { default: layoutTokens.column, [wide]: layoutTokens.homeColumn },
  },
  homeIntro: {
    marginTop: "2.75rem",
    maxWidth: layoutTokens.column,
  },
  homeSection: {
    display: { default: "block", [wide]: "grid" },
    gridTemplateColumns: "5.5rem minmax(0, 1fr)",
    columnGap: "1rem",
    marginTop: { default: "3.5rem", [wide]: "1.5rem" },
  },
  rollingLabel: {
    display: "inline-block",
    // An inline block does not pick up its parent's underline by itself.
    textDecoration: "inherit",
    textUnderlineOffset: "inherit",
  },
  scene: {
    position: { default: "relative", [wide]: "fixed", "@media (max-width: 71.99rem) and (min-height: 35rem)": "sticky" },
    insetBlockStart: 0,
    zIndex: { default: 1, [wide]: "auto" },
    insetInlineStart: { default: null, [wide]: layoutTokens.sceneStart },
    insetInlineEnd: { default: null, [wide]: 0 },
    // Below the readout there is room for the chosen entry's text.
    height: { default: "auto", [wide]: `calc(100dvh - ${layoutTokens.detailHeight})` },
    display: "flex",
    flexDirection: "column",
    marginBlockStart: { default: "1.5rem", [wide]: 0 },
    paddingBlockEnd: { default: "0.75rem", [wide]: 0 },
    backgroundColor: { default: colorTokens.background, [wide]: "transparent" },
  },
  sceneCanvas: {
    display: "block",
    width: "100%",
    height: { default: "clamp(11rem, 34svh, 22rem)", [wide]: 0 },
    flexGrow: { default: 0, [wide]: 1 },
    minHeight: 0,
    cursor: { default: "grab", ":active": "grabbing" },
    touchAction: "pan-y",
    userSelect: "none",
    WebkitTouchCallout: "none",
  },
  readout: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "0.125rem 1rem",
    maxWidth: { default: null, [wide]: layoutTokens.detailWidth },
    paddingInlineEnd: { default: null, [wide]: "1.5rem" },
  },
  readoutHint: {
    color: colorTokens.mutedForeground,
  },
  pose: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.25rem 1.25rem",
    width: "100%",
    margin: 0,
    fontFamily: typographyTokens.monospaceFont,
    fontSize: "0.75rem",
    fontVariantNumeric: "tabular-nums",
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
    gap: { default: "1.75rem", [wide]: 0 },
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  rowHeading: {
    margin: 0,
    fontSize: "0.875rem",
    fontWeight: 500,
    lineHeight: { default: "1.25rem", [wide]: "1.75rem" },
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
