# Theme toggle

The top line of every page has a `theme` button, whose `aria-label` names the theme it switches to. Clicking it switches the whole page with a circular wipe, saves the choice in `localStorage` under `portfolio-theme`, and keeps it on other pages. Without a saved choice the site is dark, whatever the system says.

## Sub-features

- `theme-default` is dark when nothing is saved; `interact.mjs --only first-visit` checks it.
- `theme-click` switches the theme, flips the button text and `aria-pressed`.
- `theme-persist` keeps the choice after navigating to another page.

## How to get to it (user POV)

- Click `theme` at the right end of the top line on any page.
- On the CV page it sits after `download pdf`.

## Driving it with check.mjs

Preconditions: the baseline in the README. `check.mjs` saves the theme named by `--schemes` before it opens a page.

- **Both themes.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/theme-both --pages "" --widths 1280 --schemes light,dark`. The light PNG has a light paper background and the button is labelled `Switch to dark theme`. The dark PNG is dark and the button is labelled `Switch to light theme`.
- **Click.** Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/theme-click --pages "" --widths 1280 --eval "(async () => { const b = document.querySelector('[data-theme-toggle]'); const before = [document.documentElement.dataset.theme ?? null, b.ariaLabel]; b.click(); await new Promise(r => setTimeout(r, 1500)); return { before, after: [document.documentElement.dataset.theme, b.ariaLabel, b.getAttribute('aria-pressed')], saved: localStorage.getItem('portfolio-theme') }; })()"`. The result shows `before: ["light", "Switch to dark theme"]`, `after: ["dark", "Switch to light theme", "true"]`, `saved: "dark"`, and the PNG is dark.
- **Persist across pages.** Click the button, then click `CV` and wait for the new page. Run `$S/check.mjs $B /tmp/verify-portfolio/evidence/theme-persist --pages "" --widths 1280 --eval "(async () => { document.querySelector('[data-theme-toggle]').click(); await new Promise(r => setTimeout(r, 1500)); const loaded = new Promise(r => document.addEventListener('astro:page-load', r, { once: true })); document.querySelector('a[href\$=\"cv.html\"]').click(); await loaded; const b = document.querySelector('[data-theme-toggle]'); return { path: location.pathname, theme: document.documentElement.dataset.theme, button: b.ariaLabel, pressed: b.getAttribute('aria-pressed') }; })()"`. The result shows `path: "/portfolio/cv.html"`, `theme: "dark"`, `button: "Switch to light theme"`, `pressed: "true"`, and the CV PNG is dark.

## Gotchas

- The wipe animation runs for about a second. Wait at least 1.5 s before reading the state or the screenshot shows half of each theme.
- The button text names the target theme, not the current one.
- On a first visit the first click goes to light.
- Links inside the site use Astro's client-side router: the page swaps without a reload and inline scripts do not run again. Any script that keeps a reference to an element goes stale after the first click. Until 2026-10-08 the theme button kept saying dark on a dark page after navigating. Always test the button after a navigation, not only on a fresh load.
- Because the document stays the same during client-side navigation, one `--eval` can click a link, await `astro:page-load`, and read the new page.
