import { basePath } from "./paths";

export interface Project {
  title: string;
  href: string;
  description: string;
  /** Role or setting, shown under the title. */
  context?: string;
}

export const experience: Project[] = [
  {
    title: "Robot vision at Captic",
    context: "physical AI engineer, since November 2026",
    href: "https://captic.com",
    description: "Captic is a startup in Ghent that makes AI vision kits for factory robots. The software finds the next bag or box on a pallet and sends the robot a pick pose, or checks bags for damage. It runs on the machine itself, not in the cloud.",
  },
  {
    title: "Medical imaging at 2Ai IPCA",
    context: "AI and software engineering intern, Portugal",
    href: `${basePath}work/medical-imaging.html`,
    description: "I wrote a Python pipeline that reads the measurements burned into echocardiography DICOM studies with OCR, extracts ECG traces, and finds the video frame each measurement image came from. That last step is an image similarity search, and it took most of the run time. I sped up the frame preparation and rewrote OpenCV's ECC alignment in PyTorch so it runs in batches on the GPU. Together, that made the search 14.9 times faster on a benchmark of 39 images, from 1182 to 80 seconds. A review tool lets a person check every value. It was an international internship, working with real clinical imaging data.",
  },
  {
    title: "Apolloon 24-hour run system",
    context: "software engineer, paid client work",
    href: `${basePath}work/apolloon.html`,
    description: "It counts laps for a 24-hour relay on three laptops on the event's own network, with no cloud. Each laptop holds the whole race in SQLite. The laptops find each other through UDP broadcasts and elect a leader by majority vote with Raft. A change counts once two of the three laptops store it, so any one laptop can die without losing a lap. After the 2026 race I rewrote it from Electron to Rust, and the code is now open source. I built it alone.",
  },
];

export const selectedWork: Project[] = [
  {
    title: "Semi-supervised learning in Rust",
    context: "bachelor research, Rust and Burn",
    href: `${basePath}blog/blog.html`,
    description: "A small CNN in Rust that classifies 38 plant diseases, trained with only 20% of the images labeled. Pseudo-labeling on the rest raised test accuracy from 86.06% to 94.90%. The release binary is about 26 MB and runs offline, and the model takes about 80 ms per image on an iPhone 12.",
  },
];

export const writing: Project[] = [
  {
    title: "Proving my race timing app's Raft code in Bend",
    context: "blog post",
    href: `${basePath}blog/proving-raft-in-bend.html`,
    description: "Modeling Apolloon's Rust Raft code in Bend 2, proving nine safety laws over every reachable state, and fixing the two live locking bugs that came out of it.",
  },
  {
    title: "Raft on three laptops at a 24-hour relay race",
    context: "blog post",
    href: `${basePath}blog/raft-24-hour-race.html`,
    description: "How three laptops with no internet agreed on all 1,115 laps of a 24-hour race. It covers the two designs I threw away, a bug I found at 1 a.m. during the live race, and three more Raft bugs I found after the Rust rewrite.",
  },
  {
    title: "Porting OpenCV's ECC to the GPU",
    context: "blog post",
    href: `${basePath}blog/ecc-on-the-gpu.html`,
    description: "How I made a step in a medical imaging pipeline 14.9 times faster without changing its answers. OpenCV gives a different answer when the input changes by one bit, so I used that as the bar for the GPU version.",
  },
  {
    title: "How I built a 26 MB offline AI with Rust and Burn",
    context: "blog post",
    href: `${basePath}blog/blog.html`,
    description: "It covers my bachelor project. It starts with the semi-supervised training and ends with the model running offline on a phone.",
  },
];

/** Every project page in the order the home page lists them. */
const readingOrder = [...experience, ...selectedWork];

/** The project listed after the given page on the home page, wrapping to the first. */
export function nextProject(href: string): Project | undefined {
  const index = readingOrder.findIndex((project) => project.href === href);
  if (index === -1) return undefined;
  return readingOrder[(index + 1) % readingOrder.length];
}
