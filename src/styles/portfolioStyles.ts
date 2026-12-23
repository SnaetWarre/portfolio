import * as stylex from "@stylexjs/stylex";
import { colorTokens, layoutTokens, typographyTokens } from "./tokens.stylex";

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
    maxWidth: "120rem",
    padding: `${layoutTokens.pageInset} ${layoutTokens.pageInset} 6rem`,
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

  rollingLabel: {
    display: "inline-block",
    // An inline block does not pick up its parent's underline by itself.
    textDecoration: "inherit",
    textUnderlineOffset: "inherit",
  },
  // Sound and theme. The words never change, so nothing beside them moves.
  control: {
    color: { default: colorTokens.mutedForeground, ":hover": colorTokens.foreground },
    ...focusRing,
  },
  controls: {
    columnGap: "1.25rem",
  },
  // Room for the longest label. The font is monospaced.
  copyLabel: {
    minWidth: "10ch",
  },

  footnote: {
    marginTop: "4.5rem",
    color: colorTokens.mutedForeground,
  },

  // End of a project page: what to read next.
  pageEnd: {
    marginTop: "4.5rem",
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
});
