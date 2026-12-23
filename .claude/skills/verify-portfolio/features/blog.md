# Blog post

`blog/blog.html` is the long write-up on semi-supervised plant disease detection in Rust. It has headings, paragraphs, figures and KaTeX formulas, and is linked from the plants chapter of the home page.

## Sub-features

- `blog-layout` reads well at desktop and phone width in both themes.
- `blog-math` renders formulas with KaTeX, with no raw TeX showing.
- `blog-figures` loads every image under `public/blog/`.
- `blog-syntax` colors keywords, types, functions, strings and numbers in every code block and text diagram.

## How to get to it (user POV)

- Click `How I built it` in the plants chapter of the home page (`#plants`).
- Open `/portfolio/blog/blog.html`.

## Driving it with check.mjs

Preconditions: the baseline in the README.

- **Layout and images.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/blog --pages blog/blog.html --widths 1920,1280,390 --schemes light,dark`. Every line reads `ok`, with no `broken-image` or `overflow-x`.
- **Math.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/blog-math --pages blog/blog.html --widths 1280 --eval "({ formulas: document.querySelectorAll('.katex').length, rawTeX: document.body.innerText.includes('\\\\frac') })"`. The result shows a non-zero `formulas` count and `rawTeX: false`.
- **Look.** Run the layout command again with `--full` and open the PNG to check that the figures and formulas sit in the text column.
- **Syntax highlighting.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/syntax --pages blog/blog.html,blog/proving-raft-in-bend.html,blog/raft-24-hour-race.html --widths 1280,390 --schemes light,dark`. Across those pages there are three Rust blocks, one Bend law, and three plain-text diagrams. Inspect the code at `#architecture`, `#incremental-learning`, `#model-and-laws`, and `#fix`; the colours are GitHub's (`--code-*` in `appearance.css`): red keywords, orange types, purple functions, blue strings and numbers. Diagrams stay mostly plain, with grey arrows. Code wraps on phones and diagrams shrink to fit; neither scrolls sideways. Toggle the theme and navigate between posts to confirm token colors follow the saved choice without a reload or client-side highlighting.

## Gotchas

- The checker skips text inside `.katex`, because KaTeX stacks glyphs on purpose. Check formulas by eye in the `--full` capture.
- Nothing in a post scrolls sideways, tables and formulas included. The formula size for phones is set in `reset.css`.
- All preformatted examples use `CodeBlock.astro`; use `lang="text"` for diagrams, and add their words to the `drawing` grammar there. Inline identifiers keep their existing neutral style.
