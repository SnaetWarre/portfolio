# Interactions

Every page responds to keys, sound and page changes in one style. The home page has a show behind a long hold, and five blue words on it do something.

## Sub-features

- `sound` is on for new visitors, with three blue bars. The button in the top line mutes it. The choice is kept in `localStorage` under `portfolio-sound`. Browsers allow no sound before the first click or key press, so no AudioContext exists until then. On an iPhone or iPad, turning it off and on within five seconds shows a note about silent mode for six seconds.
- `keys-home`: ↑ and ↓ glide between chapters, unless the chapter runs off the screen; then they scroll first. → works the drawing in view. On the pallet ← puts a sack back.
- `keys-reading`: ← and → walk the sections of posts. ↑ and ↓ keep scrolling. From 72rem a contents rail marks the section you're in.
- `hold`: hold → on the home page, or press and hold the pallet. Phases by status text: Warming up, Up to speed, Changing the pallet, Flat out, Restacking, Robot view on. It reaches the end after 43 seconds. Letting go before Restacking stops it; after that it finishes alone. Blur, a hidden tab, Escape and leaving the page stop it at once. Mute silences it and the picture goes on.
- `robot-view` colours the pallet by height, scans each new page and boxes what you point at. It lasts for the session. `leave robot view` or clicking `robots` again turns it off.
- `secrets`: blue dotted words, `[data-secret]`. Five count, all on the home page: robots (robot view), same answers (nudges the page), Space (lap timer), a laptop plug, and 20% of the labels. Each adds a blue sack beside the pallet, kept in `sessionStorage` under `portfolio-found`, and the note in the corner counts them. The posts have four more words that work the same way; the `--verdict` one does not count.
- `hold-button`: `Hold to speed up` in the captic chapter does what holding → does.

## How to get to it (user POV)

- Everything is on the live pages. Nothing needs a special URL.

## Driving it with interact.mjs

- **Everything.** Run `$S/interact.mjs $B /tmp/verify-portfolio/evidence/interact`. Every line reads `ok`. Look at the `full-hold-*` PNGs in order.
- **One part.** Add `--only full-hold`, or any of `keys`, `old-links`, `early-release`, `blur-and-mute`, `reduced-motion`, `navigation`, `mouse`, `no-script`, `touch`, `secrets`, `drawings`, `hold-button`, `post-secrets`, `steady-labels`, `first-visit`, `silent-note`. `steady-labels` checks that a button changing its label moves nothing around it. `first-visit` checks the defaults, dark with sound on; the others start muted.

## Gotchas

- Chrome's headless mode plays no audible sound. The script checks AudioContext state; listen to changes in `music.ts` or `cues.ts` yourself.
- With reduced motion there is no show. Holding for about 1.7 seconds switches robot view directly.
- Scripts live in modules that survive client-side navigation. Anything started in `astro:page-load` must be stopped in `astro:before-swap`; the `navigation` scenario counts loops to prove it.
