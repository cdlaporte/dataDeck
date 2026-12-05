# DataDeck

Live, data-driven presentations. Load a dataset and every row becomes a bubble in a
force simulation that never stops running. Explore it along one dimension, two
dimensions, or many (t-SNE), encode colour and size, filter, and annotate. Then
**snapshot** each view into a slide and present them with seamless animated
transitions. The bubbles fly from one slide's layout to the next.

## Quick start

Requires **Node.js 22 LTS** (or 20.19+). Check with `node -v`. To upgrade:

```bash
nvm install && nvm use                                   # nvm reads .nvmrc (22)
# or: brew install node@22 && brew link --overwrite node@22
```

Then:

```bash
npm install
npm run dev          # or npm start → http://localhost:5173
```

After pulling updates, run `npm install` again. If you forget, the dev server tells you.

Pick one of the bundled samples, or drop in your own CSV/TSV:

| Sample          | Rows  | What's in it                                     |
| --------------- | ----- | ------------------------------------------------ |
| Iris flowers    | 150   | 4 measurements × 3 species                       |
| Palmer penguins | 344   | Bill/flipper/mass, species, island, sex          |
| Cars 1970–82    | 406   | MPG, horsepower, weight, origin, model year      |
| Movies          | 3,201 | Grosses, budgets, ratings, genres, release dates |
| SaaS customers  | 5,000 | Synthetic plans, revenue, usage, churn           |

### Example decks

Three ready-made presentations for an intro statistics class live in `examples/`. Load one with **Open**.

**Correlation quiz** (`examples/correlation-quiz.datadeck.json`, 24 slides):

- 12 rapid-fire questions. Each question slide shows a scatter plot with its line of best fit but hides r; the answer slide reveals r and reads it as strong (|r| ≥ 0.7), moderate (≥ 0.3) or weak, positive or negative, linear.
- Samples of 200, 100 and 50 points; two tricky cases (a curved pattern with r ≈ 0, and r propped up by one outlier).
- Regenerate it with `node scripts/genCorrelationQuiz.mjs`.

**Describing scatter plots** (`examples/scatter-plots.datadeck.json`, 25 slides):

- Explanatory and response variables; direction, form and strength; in-line vs out-of-line outliers (with the outlier removed on the next slide); clusters.
- Three "describe this scatter plot" quizzes, each followed by an answer slide where the bubbles stay put and the trend line appears.
- Built on a fake class of 180 students; every correlation is constructed to hit its target. Regenerate it with `node scripts/genScatterDeck.mjs`.

**Sampling and response bias** (`examples/statistical-bias.datadeck.json`, 22 slides):

- It covers convenience, voluntary-response and under-coverage sampling, plus non-response, measurement, social-desirability, recall, observer, Hawthorne and interviewer bias.
- It is built on a synthetic town of 1,000 residents whose true values are known, so each bias is shown pulling an estimate away from the truth.
- Regenerate it with `node scripts/genBiasDeck.mjs`.

## Using it

1. **Data panel (left).**
   - Every column is profiled and typed as **quantitative** (`#`), **categorical** (`Aa`), **date** (`D`) or **text/ID** (`T`).
   - Click a type badge to override the type.
   - Click a field name to lay the data out along that single dimension.
   - Filters combine with AND:
     - categorical fields get a checklist
     - numeric and date fields get a range slider over a histogram
2. **View panel (right).**
   - **Cluster**: all rows in one group.
   - **1D**:
     - quantitative and date fields become a beeswarm along an axis
     - categorical fields become equally spaced groups, each labelled with its count
   - **2D**: any field on either axis:
     - scatter for numeric × numeric
     - strip plot for categorical × numeric
     - grid of clusters for categorical × categorical
   - **t-SNE**:
     - Choose three or more dimensions. The embedding is computed live in a Web Worker, so you watch it form.
     - Perplexity, learning rate and iteration count are adjustable, and you can pause or re-run.
     - Numeric fields are z-scored; categorical fields are one-hot encoded.
   - **Colour** by any field (categorical palette or sequential ramp) and **size** by a quantitative field.
   - **Log** toggles beside quantitative axis fields spread out skewed data. Fields with zeros or negatives use a symmetric log.
   - **Let bubbles overlap** turns collisions off, so each bubble sits exactly on its value (1D numeric, 2D and t-SNE).
   - **Reference line** (None / Mean / Median) draws the statistic of the visible rows on continuous axes:
     - 1D numeric: one line across the beeswarm
     - scatter: one line for each axis
     - strip plot (a categorical axis): one line **per category**, each labelled with its own value
     - lines respect filters and log axes, and are saved with the slide
   - **Trend line (r)** on a scatter plot draws the least-squares line through the visible rows and labels it with the correlation r. It follows filters, so excluding a point shows its effect on the line. Turn off **Show r** to keep the line but hide the number (for "guess r" slides).
   - **Bubble size** scales every bubble's area from 25% to 400% (100% in the middle; double-click the value to reset). With a size field mapped, relative sizes are kept. It is saved per slide; tick **Apply to all slides** and the slider resizes the bubbles on every slide at once (previews redraw).
   - **Drag a field** from the Data panel onto the stage. Drop it on the **X axis** or **Y axis** zone (switching to 2D if needed), on **Color**, or in the middle to **show it on its own**.
3. **Annotate.**
   - Press **A**, or use the note tool, then click a bubble, a group label or empty space.
   - Notes are anchored to a data point, a category group or a canvas position, so they follow the data as it moves.
   - Drag a note to reposition it; double-click it to edit. Notes fade in and out quickly as they appear and disappear (including between slides).
   - Press **T** (or use the text tool) to place a plain **text box** anywhere, with no dot or line.
   - Each note has its own **font size**: S, M, L, XL or 2XL.
   - Notes are responsive: when the window (and so the stage) is resized, a note's font size and its offset from its anchor scale with the stage, and notes placed on empty space keep their place within the chart area.
   - **Highlight these points** in the note editor keeps the annotated bubbles in colour (or a colour you pick) and greys out everything else. This also appears in presentations and exports.
4. **Select with a lasso.**
   - Press **L** (or use the lasso tool), or hold **Shift** and drag in the normal tool, to draw around bubbles. Shift adds to the selection.
   - The selection bar lets you:
     - **Keep only** the selection, which drills in: everything else is filtered out
     - **Exclude** the selection
     - **Annotate** the selection with a note that circles the selected bubbles wherever they move
   - Selections survive layout changes, so you can select in a scatter and see where those points land in t-SNE. Esc clears the selection.
5. **Snapshot** (**S**) saves the current view as a slide. Click a slide to load it back into the editor. If you change a loaded slide, **Update slide** (**U**) saves the changes. Drag slides to reorder them.
   The chevron in the slide strip switches to a **compact strip** of numbered chips; hover a chip to see its preview. Previews are redrawn automatically when you switch between light and dark themes.
6. **Present** (**P**) goes fullscreen. Use ←/→ (or space) to move between slides and Esc to exit.
   Each slide is shown exactly as it was snapshotted (same layout, note positions, legend and title), scaled up to fit the screen. Slide previews and PDF pages use the same framing.
   Notes stay exactly where you put them. When a note is first placed it picks a side clear of the stage edges and the legend; after that it never moves on its own.

You can also:

- drag any bubble; the live simulation pushes its neighbours aside
- scroll to zoom and drag the background to pan (the zoom is saved with the slide)
- choose the **Motion** preset at the bottom of the View panel: **Calm**, **Balanced** or **Lively**
- hover a bubble for its details
- click a legend entry to hide or show that category
- click a legend **colour swatch** to give that category a custom colour (palette, extra colours or any colour). Custom colours apply to the whole deck, every slide and both themes. **Reset colors** in the legend restores the palette

Press **⌘/Ctrl+F** to find a row by name (or any text or category value). Enter selects it, and Shift+Enter selects every match. From there you can keep it, exclude it, or annotate and highlight it.
Undo and redo (**⌘/Ctrl+Z**, **⇧⌘/Ctrl+Shift+Z**) cover view edits, filters, annotations, colours and slides.

Decks autosave to IndexedDB. **Export** offers three formats:

- a self-contained `.datadeck.json` file (dataset, field types, custom colours and slides); **Open** loads one back, or a new CSV/TSV
- a **PDF** with one page per slide
- a **PNG** of the current view

### Keyboard shortcuts

| Key           | Action                                  |
| ------------- | --------------------------------------- |
| `S`           | Snapshot view as a new slide            |
| `U`           | Update the selected slide from the view |
| `P`           | Present from the selected slide         |
| `A` / `V`     | Annotate tool / select tool             |
| `L`           | Lasso tool (or Shift-drag anytime)      |
| `T`           | Text box tool                           |
| `⌘/Ctrl+F`    | Find a data point                       |
| `⌘/Ctrl+Z`    | Undo (add Shift to redo)                |
| `Esc`         | Clear selection, back to select tool    |
| `1`–`4`       | Cluster / 1D / 2D / t-SNE               |
| `0`           | Reset zoom                              |
| `←` `→` `Esc` | Previous / next / exit (presenting)     |

## Publishing a deck (viewer only)

`present.html` is a presenter-only build of DataDeck: no editor, just the slides. Use it to put finished decks on a website.

```bash
npm run build:viewer     # writes dist-viewer/ (relative paths, copy it anywhere)
```

Copy `dist-viewer/` and your exported `.datadeck.json` files to any static host, then open:

```
present.html?deck=decks/my-talk.datadeck.json
```

| Parameter | Meaning                                                           |
| --------- | ----------------------------------------------------------------- |
| `deck`    | URL of the `.datadeck.json` file (required)                       |
| `slide`   | Slide number to start on (1-based)                                |
| `back`    | Page that Esc and the ✕ button go to (default: the previous page) |
| `theme`   | `light` or `dark` (default: follow the system)                    |

In the viewer, ←/→ (or space) change slides, **F** toggles full screen and Esc leaves. It also works inside an `<iframe allow="fullscreen">`. During development, `npm run dev` serves it at `/present.html`.

## Architecture

```
src/
  data/      CSV parsing (PapaParse), type inference + profiling, filters, formatting, samples
  state/     types (ViewState = the slide model), zustand store and actions
  engine/    framework-free core, driven by the store
    Engine.ts        orchestrator: frame loop, camera, picking, t-SNE worker, callbacks
    Simulation.ts    one persistent d3-force simulation (targets + collision)
    collide.ts       uniform-grid collision force (replaces d3.forceCollide for speed)
    Renderer.ts      three.js: every bubble in one instanced draw call, SDF circle shader
    layouts/         pure functions: (rows, spec, viewport) → per-row targets + axes/groups
    encodings.ts     colour and size scales + legends
    tsne.ts          t-SNE (sparse kNN affinities, exact repulsion), tsne.worker.ts
  overlay/   SVG layer: axes, live group labels, annotation callouts
  ui/        React components (panels, stage, slide strip, presentation controls)
  persist/   IndexedDB autosave, .datadeck import/export
```

Key ideas:

- **One simulation, forever.** Changing the view never rebuilds the simulation. The engine
  swaps per-row target positions, force strengths and collision radii and reheats, so
  every change is a transition. Filtered-out rows shrink to nothing where they stand and
  grow back in place.
- **Smooth, frame-rate-independent motion.** The simulation ticks at a fixed 60 Hz, so a
  120 Hz display doesn't double the speed. Targets glide from the old layout to the new one,
  a speed limit prevents fling, and alpha decays to a small resting value so groups come
  to rest instead of churning.
- **Calm dense clumps.** Each bubble collides at exactly its drawn radius, so packed bubbles touch with only a hairline seam. Collisions move positions directly (position-based dynamics),
  so they add no bounce energy. Bubbles inside a group's packed radius are not pulled
  inward, so the interior isn't squeezed. Collision passes scale with the number of
  visible bubbles. See `src/engine/jitter.test.ts` for the measured budget.
- **ViewState is the slide.** Layout, encodings, filters, annotations, camera and title
  are plain JSON. A snapshot is a deep copy, plus the final t-SNE embedding so
  presentations replay without recomputing.
- **Per-frame work stays out of React.** Positions, labels and annotation callouts are
  updated imperatively each frame. React re-renders only when the view or data changes.

## Development

```bash
npm run typecheck    # tsc -b
npm run lint         # eslint
npm test             # vitest unit tests (profiling, layouts, collision, t-SNE, deck files)
npm run e2e          # Playwright smoke tests (builds, serves, drives the real UI)
npm run build        # production bundle in dist/
npm run samples      # regenerate public/samples/ (downloads the public datasets)
```

`npm run e2e` uses Playwright's Chromium. To use a pre-installed browser instead, set
`PW_CHROMIUM_PATH=/path/to/chrome`. The suite runs with software WebGL, so it works on
headless machines without a GPU.

## Publishing (GitHub Pages)

DataDeck is a static site, so it can be hosted for free on GitHub Pages. The workflow in
`.github/workflows/deploy.yml` lints, tests and builds on every push to the default branch
and publishes the result. The build uses relative URLs, so it works under any path.

One-time setup:

1. Make the repository public (Settings → General → Danger Zone → Change visibility).
   GitHub Pages does not serve private repositories on the free plan.
2. Settings → Pages → **Build and deployment → Source: GitHub Actions**.
3. Push, or run the workflow by hand (Actions → Deploy to GitHub Pages → Run workflow).
   The first run fails if Pages isn't enabled yet; run it again after step 2.

The app then lives at `https://<your-username>.github.io/<repository>/`, and the example
decks can be downloaded from `…/examples/scatter-plots.datadeck.json` and `…/examples/statistical-bias.datadeck.json`.

If a deploy is rejected by the `github-pages` environment's branch rule, add your branch under
Settings → Environments → github-pages → Deployment branches.

To try the production build locally: `npm run build && npx vite preview`.

## Data sources

Iris (Fisher, 1936), Palmer penguins (Horst, Hill & Gorman, CC0), and the Cars and
Movies datasets from [vega-datasets](https://github.com/vega/vega-datasets). The SaaS
customers dataset is synthetic and generated by `scripts/genSamples.mjs`.
