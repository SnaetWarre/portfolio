// The contents list beside a long page. The box marks the section you're in.
import { brackets } from "./brackets";
import { glideTo, scrollGoal } from "./glide";

const MARGIN = 24;
let headings: HTMLElement[] = [], links: HTMLAnchorElement[] = [];
let marker: ReturnType<typeof brackets> | undefined, nav: HTMLElement | undefined;

/** Index of the section at a scroll position. The last one counts at the page's end. */
const sectionAt = (y: number, line = MARGIN + 8) => {
  const end = document.documentElement.scrollHeight - innerHeight;
  if (y >= end - 2 && end > 0) return headings.length - 1;
  let index = 0;
  headings.forEach((h, i) => {
    if (h.getBoundingClientRect().top + scrollY <= y + line) index = i;
  });
  return index;
};

let place = -1;
export function goToSection(index: number): void {
  const heading = headings[index];
  place = index;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  glideTo(index ? heading.getBoundingClientRect().top + scrollY - MARGIN : 0);
  marker?.to(links[index]);
}

/** Previous or next section, with ← and →. */
export function stepSection(by: 1 | -1): boolean {
  if (headings.length < 2) return false;
  // Near the end several sections can share one scroll position, so remember which.
  const top = (i: number) => headings[i].getBoundingClientRect().top + scrollY - MARGIN;
  const end = document.documentElement.scrollHeight - innerHeight;
  const here = scrollGoal();
  const known = headings[place] && Math.abs(Math.min(end, place ? top(place) : 0) - here) < 6;
  const now = known ? place : sectionAt(here);
  // Going back first returns to the start of the section you're reading.
  const next = by < 0 && !known && now && here > top(now) + 40 ? now : now + by;
  if (!headings[next]) return false;
  goToSection(next);
  return true;
}

const follow = () => {
  if (!headings.length) return;
  // On the way to a section, and once there, it is that one. Otherwise it is the
  // last one whose title has come up past the first third of the screen.
  const heading = headings[place], end = document.documentElement.scrollHeight - innerHeight;
  const there = heading && Math.abs(Math.min(end, place ? heading.getBoundingClientRect().top + scrollY - MARGIN : 0) - scrollY) < 6;
  marker?.to(links[heading && (there || scrollGoal() !== scrollY) ? place : sectionAt(scrollY, innerHeight / 3)]);
};
addEventListener("scroll", follow, { passive: true });

export function startRail(): void {
  const main = document.querySelector<HTMLElement>("#article, #case-content");
  headings = main ? [...main.querySelectorAll<HTMLElement>("h1, h2:not(#contents-title)")] : [];
  place = -1;
  links = [];
  if (!main || headings.length < 3) return;
  nav = document.createElement("nav");
  nav.className = "rail";
  nav.setAttribute("aria-label", "Contents");
  headings.forEach((heading, i) => {
    heading.id ||= heading.textContent!.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const link = document.createElement("a");
    link.href = `#${heading.id}`;
    link.textContent = i ? heading.textContent : "Top";
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      history.replaceState(history.state, "", i ? link.href : location.pathname);
      goToSection(i);
    });
    nav!.append(link);
    links.push(link);
  });
  main.after(nav);
  marker = brackets(nav);
  follow();
}
