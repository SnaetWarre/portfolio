# Interactions

Every page responds to keys, sound and page changes in one style. The home page has a show behind a long hold, and five things are hidden across the site.

## Sub-features

- `sound` is off for new visitors. The button in the top line turns it on and becomes `mute`. The choice is kept in `localStorage` under `portfolio-sound`. No AudioContext exists until then.
- `keys-home`: ↑ and ↓ glide between chapters, unless the text runs off the screen; then they scroll. ← and → put a sack back or pick the next one.
- `keys-reading`: ← and → walk the sections of posts. ↑ and ↓ keep scrolling. From 72rem a contents rail marks the section you're in.
- `hold`: hold → on the home page, or press and hold the pallet. Phases by status text: Warming up, Up to speed, Changing the pallet, Flat out, Restacking, Robot view on. It reaches the end after 43 seconds. Letting go before Restacking stops it; after that it finishes alone. Blur, a hidden tab, Escape and leaving the page stop it at once. Mute silences it and the picture goes on.
- `robot-view` colours the pallet by height, scans each new page and boxes what you point at. It lasts for the session. `leave robot view` or a second full hold turns it off.
- `secrets`: `[data-secret]` on the Raft post (2 of 3), the Bend post (the `--verdict` command), the ECC post (3 px), the Rust post (20%) and the apolloon chapter of the home page (Space). Each adds a blue sack beside the pallet, kept in `sessionStorage` under `portfolio-found`.

## How to get to it (user POV)

- Everything is on the live pages. Nothing needs a special URL.

## Driving it with interact.mjs

- **Everything.** Run `$S/interact.mjs $B /tmp/verify-portfolio/evidence/interact`. Every line reads `ok`. Look at the `full-hold-*` PNGs in order.
- **One part.** Add `--only full-hold`, or any of `keys`, `old-links`, `early-release`, `blur-and-mute`, `reduced-motion`, `navigation`, `mouse`, `no-script`, `touch`, `secrets`.

## Gotchas

- Chrome's headless mode plays no audible sound. The script checks AudioContext state; listen to changes in `music.ts` or `cues.ts` yourself.
- With reduced motion there is no show. Holding for about 1.7 seconds switches robot view directly.
- Scripts live in modules that survive client-side navigation. Anything started in `astro:page-load` must be stopped in `astro:before-swap`; the `navigation` scenario counts loops to prove it.
