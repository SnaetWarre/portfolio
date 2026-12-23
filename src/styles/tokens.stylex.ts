import * as stylex from "@stylexjs/stylex";

// The triplets are set in appearance.css and switch with the theme.
export const colorTokens = stylex.defineVars({
  background: "rgb(var(--paper))",
  foreground: "rgb(var(--ink))",
  // Running text, a step softer than headings.
  text: "rgb(var(--text))",
  mutedForeground: "rgb(var(--muted))",
  muted: "rgb(var(--surface))",
  border: "rgb(var(--line))",
  control: "rgb(var(--control))",
  controlBorder: "rgb(var(--control-border))",
  // Section titles, in the blue of the pallet scene's z axis.
  accent: "rgb(var(--accent))",
});

// Everything, running text included, is set in one monospaced font.
const monospaceStack = '"OpenMono", ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace';

export const typographyTokens = stylex.defineVars({
  bodyFont: monospaceStack,
  monospaceFont: monospaceStack,
});

export const layoutTokens = stylex.defineVars({
  // One narrow column on the left, as on shadcn.com.
  column: "26rem",
  // Long reads with tables and code get more room.
  articleColumn: "36rem",
  // The home list: section names beside the titles.
  homeColumn: "32.5rem",
  sceneStart: "calc(clamp(1.5rem, 6.5vw, 6rem) + 32.5rem + clamp(2.5rem, 5vw, 6rem))",
  detailHeight: "13rem",
  detailWidth: "44rem",
  pageInset: "clamp(1.5rem, 6.5vw, 6rem)",
});

// The CV follows the site theme on screen. In print, appearance.css resets
// paper and ink to white and black.
export const cvColorTokens = stylex.defineVars({
  secondaryInk: "rgb(var(--ink) / 68%)",
  subtleRule: "rgb(var(--line))",
  screenCanvas: "rgb(var(--paper))",
  sheet: "rgb(var(--paper))",
});
