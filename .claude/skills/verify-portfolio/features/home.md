# Home page

The home page is one long scroll: a short intro with the email address, then captic, inspection, medical, award, apolloon, plants and contact. From 64rem wide each chapter has a few words on the left and something that works on the right. Below that they stack. `obsidian.html` renders the same page.

## Sub-features

- `home-intro`: one paragraph with the email address and the GitHub, LinkedIn and X logos in it. The top line holds only `sound` and `theme`. There is no menu; ↑ and ↓ step through the chapters, and the one on screen has `data-current`.
- `home-reveal`: a chapter fades and rises into place the first time you reach it.
- `home-pick`: the pallet of 20 sacks. The robot takes one every four seconds until the visitor picks, drags or holds. →, a tap, or `Pick the next one` lifts the next sack.
- `home-inspection`: click a sack before the camera to open its seam or take off its label; the pusher takes it off the belt.
- `home-matching`: the search for a measured frame. A blue box and line go from frame to frame over four videos, and each frame gets a percentage: how alike the two are. Then the measurement plays the video it came from. Click any frame, or `Measure another frame`.
- `home-race` runs the two search times on one clock, 1,182 seconds in six. The seconds count along. It runs once, silently, when its bars come into view.
- `home-fusion`: the two-view model from the award paper. Click a view, or `Leave one out`.
- `home-laptops` is the three-laptop cluster.
- `home-labels`: `Label the rest` fills in the grid and grows the accuracy bar.
- `home-ending`: the contact line and logos again, then the year and one line on privacy. It says there are no cookies and no tracking; change it if that ever stops being true.
- `home-email`: written as `[at]` and `[dot]`. The built pages never contain the real address (`email.ts` puts it together on a click), so keep it out of new copy.
- `home-copy` copies the email address, turns the copy icon into a tick for four seconds and shows a status message.
- `home-old-links`: `work/medical-imaging.html` and `work/apolloon.html` redirect to `#medical` and `#apolloon`.
- `home-hold`: see [Interactions](./interactions.md).

## How to get to it (user POV)

- Open `/portfolio/`.
- On any post, click `warre snaet` or `Back to the home page` on any post.

## Driving it with check.mjs

Preconditions: the baseline in the README.

- **Layout.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/home --pages "",obsidian.html --widths 1920,1280,900,390,320 --schemes light,dark --eval "new Promise(r => setTimeout(r, 2200))"`. Every line reads `ok`.
- **Everything you can do.** Run `$S/interact.mjs $B /tmp/verify-portfolio/evidence/home-act --only keys,old-links,mouse,touch,drawings,reduced-motion`. The `drawings-*` PNGs show each drawing at work, the `reduced-motion-*` ones every chapter at rest.

## Gotchas

- The pallet scans in for 1.3 seconds and chapters take half a second to appear. Wait two seconds before judging a screenshot.
- The drawings load 500 px before you reach them and stop when they leave the screen. The frames in `matching.ts` are made up, but its scores are computed. The attention in `fusion.ts` is made up too; how it treats a missing view is from the paper.
- `[data-cluster]` keeps room for the laptops before they load. If their panel grows, raise its `minHeight` in `homeStyles.ts` or the page will jump.
- From 64rem the root font size is 87.5%, set in `interaction.css` for every page except the CV.
