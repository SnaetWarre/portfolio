# Home page

The home page is a list of nine entries (Work, Projects, Writing, Contact) tied to a point cloud of a pallet with 20 sacks. Every entry is a sack. Choosing one makes the robot carry off the sacks before it and hold that one up, inside a detection box. From 72rem wide it is one screen: the list on the left, the pallet and the chosen entry's text on the right. Below that it is one column, and the pallet stays at the top while the entries scroll past under it. `obsidian.html` renders the same page.

## Sub-features

- `home-intro` shows three intro lines (the first is the page's h1) and Copy email.
- `home-index` chooses an entry by pointing, focus, ← → ↑ ↓, a tap on the pallet, or scrolling on small screens. Corner brackets glide to its title and the readout counts to its pose.
- `home-return` keeps the sack of the page you came back from.
- `home-drag` turns the pallet. A flick keeps it turning.
- `home-copy` copies the email address, changes the button to Copied for four seconds and shows a status message.
- `home-hold`: see [Interactions](./interactions.md).

## How to get to it (user POV)

- Open `/portfolio/`.
- Click `warre snaet` or `Back to the list` on any project page.

## Driving it with check.mjs

Preconditions: the baseline in the README.

- **Layout.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/home --pages "",obsidian.html --widths 1920,1280,900,390 --schemes light,dark --eval "new Promise(r => setTimeout(r, 2200))"`. Every line reads `ok`. At 1280 by 660 the whole list down to Contact fits.
- **Choosing, copying, dragging.** Run `$S/interact.mjs $B /tmp/verify-portfolio/evidence/home-act --only keys,mouse,touch`.

## Gotchas

- The pallet scans in for 1.3 seconds. Wait two seconds before judging a screenshot.
- On wide screens the descriptions that aren't chosen have `opacity: 0`, not `display: none`, so screen readers and page search still reach them.
- The text under the pallet has room for about five lines. A longer description in `lib/projects.ts` runs off short windows.
- `--full` makes the window as tall as the page, which stretches the pallet. Judge it from a normal capture.
