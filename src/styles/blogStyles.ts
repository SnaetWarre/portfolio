import * as stylex from "@stylexjs/stylex";
import { colorTokens, layoutTokens, typographyTokens } from "./tokens.stylex";

const hairline = {
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: colorTokens.border,
} as const;

// The contents sit on the left, like the short texts on the home page, and the
// article has the rest of the screen. Only running text keeps a line length.
const wide = "@media (min-width: 72rem)";
const measure = "46rem";

export const blogStyles = stylex.create({
  article: {
    marginInlineStart: { default: 0, [wide]: "calc(17rem + clamp(2.5rem, 5vw, 6rem))" },
    fontSize: "1rem",
    outline: "none",
    // A word longer than a small phone is wide may break.
    overflowWrap: "break-word",
  },
  document: {
    scrollBehavior: {
      default: "smooth",
      "@media (prefers-reduced-motion: reduce)": "auto",
    },
  },
  image: {
    display: "block",
    maxWidth: "100%",
  },
  skipLink: {
    zIndex: 10,
  },
  blogHeader: {
    marginTop: "3.75rem",
    marginBottom: "2rem",
  },
  metadata: {
    display: "flex",
    flexDirection: "column",
    marginTop: "0.25rem",
    color: colorTokens.mutedForeground,
  },
  title: {
    margin: 0,
    fontSize: "clamp(1.625rem, 2.6vw, 2.75rem)",
    fontWeight: 500,
    letterSpacing: "-0.04em",
    lineHeight: 1.12,
    textWrap: "balance",
  },
  contents: {
    marginTop: "2.5rem",
  },
  contentsHeading: {
    margin: "0 0 0.5rem",
    fontSize: "1rem",
    fontWeight: 500,
    lineHeight: "1.5rem",
  },
  contentsList: {
    margin: 0,
    padding: 0,
    listStyle: "none",
    lineHeight: "1.625rem",
  },
  contentsLink: {},
  articleContent: {},
  articleParagraph: {
    maxWidth: measure,
    marginTop: 0,
    marginBottom: "0.875rem",
    color: colorTokens.text,
    lineHeight: 1.625,
  },
  articleList: {
    maxWidth: measure,
    marginTop: 0,
    marginBottom: "0.875rem",
    paddingLeft: "1.1rem",
    color: colorTokens.text,
    lineHeight: 1.625,
  },
  articleListItem: {
    marginBottom: "0.375rem",
  },
  articleSectionHeading: {
    margin: "4rem 0 1rem",
    fontSize: "1.375rem",
    fontWeight: 500,
    letterSpacing: "-0.02em",
    lineHeight: 1.3,
    scrollMarginTop: "1.5rem",
  },
  articleSubheading: {
    margin: "2rem 0 0.5rem",
    fontSize: "1rem",
    fontWeight: 500,
    lineHeight: "1.25rem",
  },
  articleMinorHeading: {
    margin: 0,
    fontSize: "0.875rem",
    fontWeight: 500,
    lineHeight: "1.25rem",
  },
  articleLink: {},
  // The key figures, side by side.
  statisticGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(9.5rem, 1fr))",
    gap: "1.5rem 2rem",
    margin: "0 0 2.5rem",
  },
  statisticItem: {
    display: "grid",
    alignContent: "start",
    lineHeight: 1.4,
  },
  statisticNumber: {
    fontSize: "clamp(1.625rem, 2.6vw, 2.75rem)",
    letterSpacing: "-0.05em",
    lineHeight: 1.2,
    whiteSpace: "nowrap",
  },
  statisticLabel: {
    color: colorTokens.mutedForeground,
    fontSize: "0.875rem",
  },
  monospace: {
    fontFamily: typographyTokens.monospaceFont,
  },
  inlineCode: {
    padding: "0.0625rem 0.25rem",
    backgroundColor: colorTokens.muted,
    fontSize: "0.85em",
  },
  // Nothing scrolls sideways. Code wraps when the screen is narrow; a drawing made
  // of characters would fall apart, so that shrinks until it fits.
  codeBlock: (columns: number) => ({
    "--fit": `calc((100vw - 2 * ${layoutTokens.pageInset} - 1.75rem) / ${columns} / 0.602)`,
    margin: "1.5rem 0",
    padding: { default: "0.75rem", [wide]: "1.25rem" },
    ...hairline,
    backgroundColor: colorTokens.muted,
    color: colorTokens.foreground,
    fontSize: "0.875rem",
    lineHeight: 1.6,
    whiteSpace: "pre-wrap",
    wordBreak: { default: "break-all", [wide]: "normal" },
  }),
  drawing: {
    fontSize: "min(0.875rem, var(--fit))",
    whiteSpace: "pre",
  },
  codeInsideBlock: {
    padding: 0,
    backgroundColor: "transparent",
    color: "inherit",
    fontSize: "inherit",
  },
  table: {
    width: "100%",
    margin: "1.5rem 0",
    borderCollapse: "collapse",
    fontSize: { default: "0.6875rem", [wide]: "0.9375rem", "@media (min-width: 40rem) and (max-width: 71.99rem)": "0.875rem" },
  },
  tableCell: {
    padding: { default: "0.375rem 0.375rem", [wide]: "0.625rem 1rem" },
    ...hairline,
    textAlign: "left",
    verticalAlign: "top",
  },
  tableHeading: {
    backgroundColor: colorTokens.muted,
    fontWeight: 500,
  },
  tableRow: {},
  imageWrapper: {
    margin: "1.5rem 0",
  },
  articleImage: {
    width: "100%",
    height: "auto",
    ...hairline,
  },
  imageCaption: {
    marginTop: "0.5rem",
    color: colorTokens.mutedForeground,
    fontSize: "0.8125rem",
    lineHeight: 1.5,
  },
  // Pipeline steps stack like the flow boxes on the project pages.
  pipeline: {
    margin: "1.25rem 0",
  },
  pipelineStep: {
    marginBottom: "0.5rem",
    padding: "0.5rem 0.75rem",
    ...hairline,
  },
  pipelineLabel: {
    display: "block",
    fontWeight: 500,
  },
  pipelineDetail: {
    display: "block",
    marginTop: "0.125rem",
    color: colorTokens.text,
  },
  methodsGrid: {
    margin: "1.25rem 0",
  },
  methodCard: {
    marginBottom: "0.5rem",
    padding: "0.5rem 0.75rem",
    ...hairline,
  },
  methodDescription: {
    margin: "0.125rem 0 0",
    color: colorTokens.text,
    fontFamily: typographyTokens.bodyFont,
    lineHeight: 1.5,
  },
  articleFooterMetadata: {
    marginTop: "2rem",
    color: colorTokens.mutedForeground,
  },
});
