# Powers of Ten · picking up the project

[Open the atlas](https://antoine-levitt.github.io/powers-of-ten/) · [Browse the topic tree](https://antoine-levitt.github.io/powers-of-ten/#map) · [Scientific references](docs/references.md)

This is a teaching tool. Follow a point from the observable universe down
to an atomic nucleus. The long-term goal is to reach atoms from every
subject. Placeholders are fine while the atlas grows. The most useful question when reviewing a transition
is “Would a student think the next thing really is inside the previous one?”

[Searchable anatomy index](https://antoine-levitt.github.io/powers-of-ten/anatomy.html)
lists routes by system. Update the rows in [docs/anatomy.html](docs/anatomy.html)
when adding a route. The build gives the links the current bundle version.

## Where we left off · 29 December 2026

The pre-v1 infrastructure pass is complete. This is a stopping point.
The site is on GitHub Pages. No v1 tag or release has been made in this pass.
For v1 keep the present scope and concentrate on human and leaf biology.
New terrestrial and space routes are for v2. See the [biology review](docs/anatomy-review.md) for the reasoning behind the branches.

Keep ordinary zoom in the same viewing plane. Depth is deferred for the
atlas as a whole. Leave the [old inserts](archive/specimens/) out of
the viewer, bookmarks and search. This includes the leaf mesophyll and
vascular sections, transverse femur and organ cutouts. On the canvas
keep labels, the scale and the bottom-right scene name and trail.
Explanations open on request. The book opens the GitHub README and the
button with three horizontal lines opens the atlas tree.

- The anatomy index lists 50 routes tested by zooming straight to atoms.
  Some other points, including the eyes and ears, stop at the surface.
  Test off-centre points separately, especially near tissue boundaries.
  Several organs still share illustrative cells and atomic views repeat
  small projections.
- Try [heart muscle](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-myocardium),
  [thyroid follicles](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-thyroidFollicles)
  and a [lymphocyte](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-lymphocyte).
  Human and plant nuclei share [chromatin](src/molecular/chromatin.js),
  including illustrative linkers and the Arabidopsis nucleosome model.
- The [midrib](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-midrib)
  stays on the leaf surface. Follow a guard cell into a
  [chloroplast](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-chloroplast)
  and on to [magnesium](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-pigmentMg).
  Check rotated leaves on trees too.
- The release checks cover 331 search entries and 50 anatomy routes.
  The Pages workflow runs the model tests and a short Chrome suite before
  deployment. The final pass ran 33 model tests and 15 focused browser
  tests in each of Chrome and Playwright WebKit on Linux. Safari on a
  physical phone remains unverified.
  On phones, card zoom centres the pin. Tap the pin to reopen its card. Pinches and wheel zoom stay
  anchored to the gesture.
- Large-scale geography uses real imagery and data. Local places,
  buildings and people are illustrative. No individual house or tree
  should be presented as a survey observation.

The [quadriceps slowdown](https://antoine-levitt.github.io/powers-of-ten/#view/1/0.0000025240793327191404,7.028406799307547,5.764869555198679/block,241075.45132755768,229484.86441530043)
came from closing thousands of subpaths on one growing myosin mask.
At low magnification the renderer now repeats a single row of heads.
The offsets between rows also drive inspection and the overview.
Air sacs use seeded geometry. Check the capillary and oxygen bookmarks
after changing those seeds.

For overlapping shapes, start with the [region stack](ENGINE.md#regions-inside-a-scene).
The body plate, heart, kidney, forest floor and forest tiles share it.
The lung uses the same path test for its capillary mesh. Keep anatomical
paths and cell arrangements in the model. The engine handles occlusion,
point queries and grid traversal. The kidney uses the same grid on both
sides of the body. The browser checks include a tubule across a row
boundary and pans across chambers, vessel walls and renal pyramids.

[Tissue routes](src/human/tissue.js) bind a host, material and local origin
at setup. A single patch supplies drawing and inspection, including the
transition scale. The chest still handles airways, heart muscle and fluid
inside a kidney separately. The lymphocyte, its nucleus and the platelet
use the engine’s path test for both point queries and viewport coverage.
The final extraction preserved rendered pixels in 510 anatomy views and
the topic and title at 10,200 sampled points compared with e3c7e2d.
These were comparison checks, not a scientific review.

For further performance work, start with [cellulose](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-cellulose).
Skipping covered layers helped redraws, but the 90th percentile frame still took 33 ms in software Chrome with preview reuse. The last pass improved continuous
zoom through heart muscle, fingerprints and keratin. Whole-body zoom
changed little. Measure first entry and continuous motion separately.

## Decisions worth keeping

- Keep one overhead viewpoint. Reveal structure as scale changes, with
  the surroundings still visible. Prefer legible procedural drawings.
  Use measured structures or real imagery when they add information.
- Pan and zoom like a map. A single tap on empty space opens nothing.
  Labels identify examples. The lower-right button describes the enclosing
  scene. Keep explanations in pop-ups, in plain high-school-level prose.
  The longer text adds science and explains simplifications.
- The model, drawing, labels and shared links must agree on positions.
  Use metres and nearby coordinate origins. Device pixel ratio changes
  sampling, never the identity of the object. Preserve named examples.
- Prefer small fixes supported by a visible problem or measurement.
  No general engine rewrite is planned.

## Find the relevant code

The scripts share a scope and load in the order in [index.html](index.html).
Start with [makeAtlas](src/engine/atlas.js) for how the models fit together.
The browser console exposes `liveAtlas.scene` and `liveAtlas.draw` after loading.

| Task | Start here |
| --- | --- |
| Trace a pasted location | [viewer](src/ui/viewer.js) → [location](src/engine/location.js) → [camera](src/engine/camera.js). Keep `#view/1/…` and the historical `#leaf/locate-…` URLs working. |
| Fix a scale transition | [renderer](src/engine/renderer.js), [gesture previews](src/engine/interactive.js), [Earth routing](src/earth/earth.js). Compare `inspect` for the point, `context` for the scene and `paint` for the image. |
| Trace a person | [house](src/earth/house.js) → [person](src/human/person.js) → [chest](src/human/chest.js) → [heart](src/human/heart.js), [muscle](src/human/muscle.js) or [blood](src/human/blood.js). |
| Add a tissue | Map the organ in [tissue](src/human/tissue.js). Define its repeat distances and ordered shapes in [tissue fields](src/human/tissue-fields.js). Drawing visits a rectangle in µm and picking visits a point. See [blood cells](src/human/sections.js) and [matter](src/human/matter.js). |
| Trace a kidney | [Anatomy](src/human/anatomy.js) draws the [section](src/human/kidney.js) behind the gut. The two sides share a reflected model. |
| Add a topic | Check [search](src/ui/search.js), [guide](src/ui/guide.js), [tree](src/ui/map.js) and [labels](src/ui/labels.js). Enter a topic once in the tree and use `@` for cross-links. |

## Run and verify

Serve the checkout with `python3 -m http.server 8000 --bind 127.0.0.1`.
After source edits, run `python3 bundle.py` and `python3 bundle.py --check`.
Keep the updated cache keys in Git. Leave generated `atlas.html` and site
output out of Git. Pushes to `main` trigger GitHub Pages.

Run `node --test tests/atlas.test.cjs` for model checks. Browser tests
need Chrome and [playwright-core](docs/development.md#tests). Check the pass and
skip counts. For a focused pass after bundling, try

```sh
node --test --test-name-pattern='region stack|organ boundaries|a tissue tip|former specimen|table grain|each search result|atlas tree|location links|front view|panning over hair|anatomy plan|off-centre|slow desktop zoom' tests/browser.test.cjs
```

For visual work, capture [the same journey before and after](ENGINE.md#comparing-two-builds).
Pan off centre and zoom back out. Check phone and desktop proportions.
Keep temporary captures outside the checkout. Update this note at the
end of a substantial task, replacing stale status instead of keeping a diary.
