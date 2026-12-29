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

For v1 keep the present scope and concentrate on human and leaf biology.
New terrestrial and space routes are for v2. See the [biology review](docs/anatomy-review.md) for the reasoning behind the branches.

Screen-only visits in Chrome covered the heart, airways, leaf transport,
epidermis, seawater and quartz. The phone visits used touch emulation.
The next useful check is on a real phone with a first-time visitor.
Try finding water from the leaf without typing “xylem”, then returning
to the surface. The vein and midrib cards link to a cross-section.
On phones, card zoom centres the pin. Pinches and wheel zoom stay
anchored to the gesture. Explore atom follows the visible part selected
even when another atom covers its centre.

- [Garden](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-person) → [anatomy](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-anatomy) → [heart muscle](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-myocardium).
  Everyone on the blanket changes representation together. Follow the
  wall into muscle and actin, or a vessel into blood and haemoglobin.
  At the [femur](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-femur),
  zoom straight in through the wall of a transverse section to an
  [osteon](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-osteon).
  Pan towards the middle of the shaft for marrow.
  At the [kidney](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-kidney),
  follow the cortex into a [glomerulus](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-glomerulus)
  or follow the pelvis towards the bladder. Zoom straight in from either
  the femur or kidney bookmark to reach iron in haemoglobin. The pale
  space in [Bowman’s capsule](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-bowmanCapsule)
  and the centre of a renal tubule lead to oxygen in water. Marrow now leads
  to fat and the mineral layers to calcium.
  The [marrow fat cells](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-marrowFat)
  fill the entire cavity. Zoom anywhere in an orange droplet for repeated
  triglycerides. Dark flattened nuclei lead to DNA and the rest of the cavity to water. Try [a droplet away from the centre](https://antoine-levitt.github.io/powers-of-ten/#view/1/0.000055,-1.9627886,-5.901/block,-5651614.548672442,858424.8644153004).
  Its centre of view leads to carbon.
- All 71 routes in the anatomy index now keep a nucleus in view on a
  straight zoom, including the left ventricle. The [main bronchus](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-mainBronchus)
  and trachea share a continuous air field inside the drawn lumen.
  Smaller airway generations and microscopic wall structure are omitted.
  Keep new detail attached to the geometry being explored. Avoid adding
  circular specimens. Several older organ routes still use them.
  Human and leaf nuclei share [chromatin](src/molecular/chromatin.js),
  including the illustrative linkers and the Arabidopsis nucleosome model.
  The [red pulp](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-redPulp)
  and [thyroid capillary](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-thyroidCapillary)
  lead to iron. [Dentine](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-dentine)
  leads to oxygen in tubule fluid.
  Try the [thyroid](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-thyroid) for iodine,
  a [tooth](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-incisor) for calcium,
  [spleen](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-spleen) for DNA
  or [bile](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-bile) for cholesterol.
  The two eyes and ears share routes. The arm and leg views expose muscle
  on one side and bones on the other. Any glomerular loop leads to blood.
  You can now zoom off centre throughout the anatomy plate. Try the
  [nerve fibres](https://antoine-levitt.github.io/powers-of-ten/#view/1/0.000065,-2.151,-6.696/block,-5651614.548672442,858424.8644153004)
  or the [beta-cell nucleus](https://antoine-levitt.github.io/powers-of-ten/#view/1/0.000008,-2.11599712,-6.35299982/block,-5651614.548672442,858424.8644153004).
  Within a section, `zone`, `boundary` and `segment` attach materials to drawn
  features. Unspecified areas open into [representative tissue](src/human/tissue.js).
  The [thyroid follicles](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-thyroidFollicles)
  continue across the gland. Try a [lining cell outside the original section](https://antoine-levitt.github.io/powers-of-ten/#view/1/0.000034,-2.10944,-6.678/block,-5651614.548672442,858424.8644153004).
  Its purple nucleus leads to DNA. Pan towards the golden centre for
  thyroxine or between follicles for collagen. The field repeats every
  eight rows and columns.
  Several organs still share the same illustrative cells. The atomic
  views repeat small projections. Water fills gaps between haemoglobin
  molecules and between filaments. Thick filaments use a myosin sample.
  The off-centre browser test visits every route and every section level.
  It looks for an atom within 1.56 nm and follows it into the nucleus.
  This checks coverage at sample points. Review the biology of each
  transition separately, especially when adding a new material mask.
- [Leaf](https://antoine-levitt.github.io/powers-of-ten/#leaf) → [chloroplast](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-chloroplast) → [magnesium](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-pigmentMg).
  [Midrib](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-vascularBundle) → xylem water or [phloem sugar](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-phloem).
  [Spongy mesophyll](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-mesophyll) → chlorophyll or [carbon dioxide](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-leafAir).
  The [sections](src/leaf/sections.js) use the forest field renderer.
  The leaf also supplies microscopic structures to other plants. Check
  a rotated example after changing it.
- Large-scale geography uses real imagery and data. Local places,
  buildings and people are illustrative. No individual house or tree
  should be presented as a survey observation.

The [quadriceps slowdown](https://antoine-levitt.github.io/powers-of-ten/#view/1/0.0000025240793327191404,7.028406799307547,5.764869555198679/block,241075.45132755768,229484.86441530043)
came from closing thousands of subpaths on one growing myosin mask.
At low magnification the renderer now repeats a single row of heads.
The offsets between rows also drive inspection and the overview.
Air sacs and mesophyll use seeded geometry. Check the capillary and
oxygen bookmarks and both mesophyll targets after changing those seeds.

For further performance work, start with [cellulose](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-cellulose).
It still has occasional slow frames. The last pass improved continuous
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
| Add a tissue | [Sections](src/human/sections.js) defines bookmarks, windows and guide text. See the support, neural, visceral and organ art files alongside it. The cortical and digestive samples use [neural-fields](src/human/neural-fields.js) and [gland-fields](src/human/gland-fields.js). [Matter](src/human/matter.js) projects and picks atoms in the final window. |
| Trace a kidney | [Anatomy](src/human/anatomy.js) draws the [section](src/human/kidney.js) behind the gut. The two sides share a reflected model. |
| Trace the femur | [Anatomy](src/human/anatomy.js) → [bone](src/human/bone.js). The shaft scales with the person. The osteons keep their size in micrometres. |
| Add a topic | Check [search](src/ui/search.js), [guide](src/ui/guide.js), [tree](src/ui/map.js) and [labels](src/ui/labels.js). Enter a topic once in the tree and use `@` for cross-links. |

## Run and verify

Serve the checkout with `python3 -m http.server 8000 --bind 127.0.0.1`.
After source edits, run `python3 bundle.py` and `python3 bundle.py --check`.
Keep the updated cache keys in Git. Leave generated `atlas.html` and site
output out of Git. Pushes to `main` trigger GitHub Pages.

Run `node --test tests/atlas.test.cjs` for model checks. Browser tests
need Chrome and [playwright-core](README.md#tests). Check the pass and
skip counts. For a focused pass after bundling, try

```sh
node --test --test-name-pattern='midrib transport|table grain|each search result|atlas tree|location links|front view|human sections|anatomy plan|off-centre|slow desktop zoom' tests/browser.test.cjs
```

For visual work, capture [the same journey before and after](ENGINE.md#comparing-two-builds).
Pan off centre and zoom back out. Check phone and desktop proportions.
Keep temporary captures outside the checkout. Update this note at the
end of a substantial task, replacing stale status instead of keeping a diary.
