# Home page

The home page is one long scroll with seven chapters: the intro, captic, medical, award, apolloon, plants and contact. A point cloud of a pallet with 20 sacks stays on stage. The robot unstacks it as you go down and stacks it again as you go up, so sack 20 is the last one at the end of the page. From 64rem wide the text is on the left and the pallet on the right. Below that the pallet has the top 44% of the screen and each chapter's text slides up over it. `obsidian.html` renders the same page.

## Sub-features

- `home-menu` glides to a chapter and puts it in the address. Corner brackets follow along. Hidden below 64rem.
- `home-pick`: →, a tap on the pallet, or `Pick the next one` lifts the next sack. The numbers in the captic chapter count to its pose.
- `home-race` runs the two search times in the medical chapter on one clock, 1,182 seconds in six.
- `home-laptops` is the three-laptop cluster in the apolloon chapter. It loads when you reach the medical chapter.
- `home-drag` turns the pallet. A flick keeps it turning.
- `home-copy` copies the email address, changes the button to Copied for four seconds and shows a status message.
- `home-old-links`: `work/medical-imaging.html` and `work/apolloon.html` redirect to `#medical` and `#apolloon`.
- `home-hold`: see [Interactions](./interactions.md).

## How to get to it (user POV)

- Open `/portfolio/`.
- Click `warre snaet` or `Back to the home page` on any post.

## Driving it with check.mjs

Preconditions: the baseline in the README.

- **Layout.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/home --pages "",obsidian.html --widths 1920,1280,900,390 --schemes light,dark --eval "new Promise(r => setTimeout(r, 2200))"`. Every line reads `ok`.
- **Everything you can do.** Run `$S/interact.mjs $B /tmp/verify-portfolio/evidence/home-act --only keys,old-links,mouse,touch,reduced-motion`. The `reduced-motion-*` PNGs show every chapter at rest.

## Gotchas

- The pallet scans in for 1.3 seconds. Wait two seconds before judging a screenshot.
- `[data-cluster]` keeps room for the laptops before they load. If their panel grows, raise its `minHeight` in `homeStyles.ts` or the page will jump.
- The 64rem breakpoint is in `homeStyles.ts`, `home.ts` and `pallet.ts`.
- `--full` makes the window as tall as the page, which stretches the pallet. Judge it from a normal capture.
