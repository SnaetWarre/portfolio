# Warre Snaet
**Physical AI Engineer at [Captic](https://captic.com) | Python**

> 🚧 **This profile is just the code storage.**
> The real breakdown of my projects, deep-dive case studies, and edge-AI research is on my portfolio.

### 👉 [snaetwarre.github.io/portfolio](https://snaetwarre.github.io/portfolio/)

---

### What I'm Building
I build dependable software around applied AI: Python backends, data pipelines, computer vision, APIs, validation tools, and deployable applications.
*   **Currently:** Starting as a physical AI engineer at [Captic](https://captic.com) in Ghent in November 2026. Captic makes AI vision kits for factory robots.
*   **Education:** Graduated with distinction in AI Engineering from Howest.
*   **Recent work:** A medical-imaging OCR and source-matching pipeline at 2Ai IPCA, plus a paid local-first race operations platform.
*   **On the side:** Exploring Rust, Burn, and edge AI through personal projects.

**Don't read the code, read the story:**
[**Read my technical write-up: "Semi-Supervised Plant Disease Detection in Rust"** →](https://snaetwarre.github.io/portfolio/blog/blog.html)

---

[LinkedIn](https://www.linkedin.com/in/warre-snaet-272354370/) • [Email](mailto:warresnaet@icloud.com)

### Updating the CV

The published HTML CV is [`src/pages/cv.astro`](src/pages/cv.astro), with its
StyleX rules in [`src/styles/cvStyles.ts`](src/styles/cvStyles.ts). The separate
downloadable PDF and application variants are generated from the document
sources in the repository root and [`cv-variants/`](cv-variants/).

```bash
uv sync
npm run build:cv
npm run build
```

`uv sync` creates and updates the locked local Python environment. The CV script
regenerates the downloadable PDFs and application variants. The Astro build
generates `cv.html` from the Astro/StyleX source and copies only the public PDFs
into `dist/`.

### Building the site

The portfolio uses Astro layouts and components with StyleX, then builds to
static HTML and extracted atomic CSS. No client framework is shipped to visitors.

```bash
npm install
npm run dev
npm run check
npm run build
```

### How the interactions work

The scripts in [`src/scripts`](src/scripts) are plain TypeScript with no
dependencies. Everything that moves uses the spring in `spring.ts`.

| file | what it does | loads |
| --- | --- | --- |
| `feel.ts`, `rail.ts`, `glide.ts`, `brackets.ts` | keys, page changes, contents rail, scrolling, the detection box | every page |
| `home.ts`, `pallet.ts` | the chapters and the pallet | home page |
| `inspection.ts`, `matching.ts`, `fusion.ts`, `labels.ts`, `sketch.ts` | the drawings, and the canvas they share | near their chapter |
| `sound.ts` | the sound switch; `ON_BY_DEFAULT` sets the first-visit choice | every page |
| `cues.ts`, `synth.ts` | the interface sounds | when sound is on, which is the default |
| `shift.ts`, `music.ts` | what holding → starts, and its music | on a hold |
| `robot.ts` | robot view | on a hold, or while it is on |
| `secrets.ts`, `raft.ts` | the dotted blue words, and the three laptops | when clicked, or near the laptops |
