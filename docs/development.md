# Developing the atlas

[Open the atlas](https://antoine-levitt.github.io/powers-of-ten/) · [Project README](../README.md)

## Running locally

For a short introduction to maintaining the project, see the
[handoff](../HANDOFF.md) and [tests](#tests).

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root and open
[localhost](http://127.0.0.1:8000/). For a single offline file, run
`python3 bundle.py` and open the resulting `atlas.html` in a browser.
After editing the site, run `python3 bundle.py`. It updates content hashes
in the page, scripts and worker imports. Commit the updated references
along with the sources. `python3 bundle.py --check` reports stale references
without writing files.

GitHub Actions runs `python3 bundle.py --site _site` on pushes to `main`
and publishes just that directory to Pages. Use a fresh output directory.
This build groups scripts into two cacheable downloads, one for the map
tables and one for the app. It embeds the small preview sheets and the
CSS. Full images and the terrain worker load on demand. Test the production
build locally by serving the output directory over HTTP. Keep generated
site files and the offline HTML out of Git.

See [Adding a landscape](../ENGINE.md) for the rendering and inspection conventions.

## Repository layout

- `index.html` loads the scripts in dependency order. `bundle.py` uses that same list for offline builds.
- `src/engine/` contains the camera, drawing and geometry helpers. `src/ui/` contains the viewer, labels, search and guide.
- `src/space/`, `src/earth/`, `src/human/`, `src/forest/`, `src/leaf/` and `src/molecular/` contain the models and their renderers.
- `assets/` holds map data, satellite images, leaf previews and molecular coordinates. `tools/` contains their generators.
- `tests/` contains unit tests, browser checks and visual comparisons. `sizing/` contains performance measurements.
- `archive/` preserves code from the cloth and print prototypes. The site loads neither prototype.

## Archived prototypes

The [original cloth and print models](../archive/README.md) include a
polyethylene weave and a halftone print. The viewer now uses
[cotton](../src/human/cotton.js) for the blanket and clothes.

## Checking continuity

Press **V**. The two images show
the same square at the selected point (otherwise the centre). One is drawn
directly. The other is built from four adjacent tiles at twice the resolution,
then averaged back down.

Use the browser console to sweep a range of scales. Coordinates and pixel
sizes are in metres. Each field is 192 pixels square.

```js
const rows = await checkContinuity({steps:48})
console.table(rows.sort((a,b)=>b.error-a.error).slice(0,5))
```

- `z` is log₁₀ magnification relative to the starting field.
- `error` is the mean absolute difference over pixels and RGB channels.
  `drift` is the largest absolute change in a channel mean. Both use
  8-bit display values. Set `keepImages:true` to retain the image pairs.
- Try points in uniform material, across a boundary and in a gap.
  A large error can indicate a change of position or contrast. A small
  one can hide a missing thin structure. Check the images alongside the
  numbers. The final sample also evaluates the renderer one octave past
  the zoom limit.

To isolate a change in sampling rate, add `sameField:true`. The two
renders then use the same camera and physical magnification. One is a
moving preview at pixel ratio 1 and the other a settled view at ratio 2,
reduced to the same size. This catches structures that appear or disappear
when the user lifts a finger. For instance, with the leaf open, try

```js
const {target} = liveAtlas.scene.views.magnesium()
console.table(await checkContinuity({
  ...target, pixel:2.5e-10, steps:0, sameField:true
}))
```

For each new specimen, decide which fine features contribute to the
coarse view. Reduce their geometry or average their appearance before
inventing a coarse symbol. Keep lighting, colour and annotations separate.
Where the scientific representation changes, preserve landmarks and
explain the change. The comparison measures consistency, not accuracy.

## How it works

- [makeAtlas](../src/engine/atlas.js) constructs one model. It places the leaf
  on the forest floor, adds Earth and space, then makes atomic detail
  available wherever a material supplies an atom centre.
- [Camera](../src/engine/camera.js) maps metres to CSS pixels. The leaf fits
  at zoom zero. Each unit of zoom divides the visible width by ten.
  The initial view is Earth. Negative zoom extends to the observable universe.
- [atlasRenderer](../src/engine/renderer.js) dispatches to the space, atomic
  or planetary renderer. The latter uses the plan from `earth.js` to
  blend the globe, terrain and local illustrations.
- `fields.js` draws a repeating sample at each scale. A path within the
  sample selects the next level for both rendering and inspection.
  Keep the 12 most recently used generated tiles. Each repeat clips the next level to its
  own bounds. The cell image includes small organelles, so their internal
  paths can wait until the membranes resolve. Translucent moss leaves,
  algal cells and water films are blended into the samples once. The
  inspector follows the foreground. A region can also have its own
  position and orientation within a repeat. The bacterial envelope, DNA
  and ribosomes use the same local coordinates for drawing and inspection.
  A fully opaque region can skip drawing
  its ancestors when it fills the view. `forest-biology.js` and
  `forest-geology.js` define the regions. `forest-chemistry.js` connects
  them to molecular and crystal structures. The moss and lichen also
  reuse the leaf's organelle renderer.
- At cell scale, `epidermis.js` caches drawings of organelles of equal
  size. Each chloroplast keeps its own arrangement of membrane stacks.
  At higher magnification `antenna.js` draws small proteins in batches
  along each membrane. The row spacing and the position of each protein
  come from the same calculation used by the inspector.
- `composite.js` uses WebGL 2 for soil aggregates at 0.3–1.1 µm per CSS
  pixel. One shader blends sand, organic debris and the water film using
  the paths that also define the inspector. The outer contours still use
  Canvas. While this pass is available the moving preview can use up to
  1.68 million pixels in soil. Setup runs in idle time. Canvas handles
  unsupported hardware, setup failures and context loss.
- `viewer.js` chooses the enclosing scene from the physical span and
  centre. When the proposed scene changes, four nearby probes can retain
  the previous name across a narrow boundary. A scene has its own guide
  topic and title independent of the point being inspected.
- `viewer.js` handles gestures, inspection and the ruler. Navigation reuses
  one scene and renderer. The `#leaf/` prefix in links is historical.
  A 48 MiB least-recently-used cache shares decoded source images
  across visits. This budget counts RGBA pixels. It excludes the active
  model, frame buffers, temporary images and browser caches.
  The forest loads a small preview sheet at startup. The full relief and
  tissue images stream separately as the blade approaches the relevant
  magnifications. Deep links can skip both. Failed requests leave the
  preview usable. Leaving a region cancels obsolete detail loads.
- `detail.js` keeps two choices separate. Use `refinement` for the
  continuous change of representation with log magnification. Pass CSS
  pixels per physical unit, regardless of device pixel ratio. Use
  `filteredImage` for the raster resolution, passing the actual number of
  device pixels across a stamp or texture period. The renderer generates
  smaller images by successive 2× reductions and keeps the model's original
  origin and period. Water, air and chlorophyll all
  use this filter.
- `interactive.js` provides `interactiveRenderer`. Supply a drawing function
  that accepts a target context, viewport, pixel ratio and motion flag.
  Any coarser preview must preserve the camera and model.
  A gentle zoom can crop the sharp image already on screen. Faster motion
  uses a padded draft, typically up to 420,000 pixels. Reuse always
  samples the original image, so small changes do not compound blur.
  On settling, the viewer renders a fresh image. A worker can refine
  regional terrain during motion. See [Drawing budget](../ENGINE.md#drawing-budget).
- `air.js` shares a seeded particle sample between rendering, picking and
  explicit navigation in the two gas regions. Each specimen clips it to
  the exposed area.
- `regions.js` provides local coordinate transforms and the coverage registry.
  `antenna.js` places copies of one LHCII model in each visible stack.
  The same transforms carry pigment positions into the viewer and map a
  tap back to the original atomic sites.
- `blade.js` constructs the outline and draws the uncut surface. `pavement.js`
  generates the shared walls and organelles. `leaf.js` shifts each view
  to a nearby frame in µm and maps inspection targets back into metres.
- `src/ui/map.js` places each search topic in one branch. Prefix a topic
  with `@` to link to its home from another branch. The browser test
  checks that every topic occurs once and every reference resolves.
- `search.js` locates one example of each guide topic using a physical
  offset from a named view or the specimen centre. Its browser test checks
  every result against the model at phone and desktop sizes.
- `guide.js` holds a short description, a longer explanation and a model
  note for each topic. An inspection returns the topic key, optionally
  with an observation about that particular instance. The same element
  can have different explanations in a pigment, water or a plastic fibre.
- `leaf-cells.js` specifies the organelles and `epidermis.js` draws them. `water.js` and
  `cytoplasm.js` each share geometry between picking and rendering.
  `chemistry.js` and `materials.js` share atomic projections, symbols and
  hit testing between membranes, organelles and fluids.
- `epidermis.js` uses the generated blade for transmitted light while the
  surface relief appears. That illumination fades in the cutaway. At
  cell scale the cached and live views share the same organelle geometry.
  Membrane lanes resolve according to the screen spacing between sacs.
  At very high magnification a stroke covering the whole field can be
  replaced by a local fill. Atoms and labels use the same positions at
  every sampling rate.
- After changing the cell geometry or colours, run `node tools/bake-leaf.cjs`
  to rebuild the preview, `relief.webp` and `tissue.webp` from the paths used at
  high zoom. This needs the browser test dependencies below. Run
  `python3 bundle.py` afterwards to refresh the standalone viewer.

Earth and its local examples share one camera. New landscapes can be
registered in `earth.js`. See [Adding a landscape](../ENGINE.md).

## Performance checks

Run `node sizing/motion.cjs` on a desktop after building the bundle to
compare moving previews with and without reuse. This uses a headed Chrome
window and prints the GPU and Canvas 2D status. Set `HEADLESS=1` for a
headless run. On Linux, `HEADLESS=1 GPU=1` requests hardware acceleration
through ANGLE and OpenGL. Check the renderer printed by the benchmark.
Pass topic keys to limit the run, e.g. `node sizing/motion.cjs pore nucleus`.
Each column pair reports fps and the 90th percentile frame interval across
a 31-frame zoom and pan. The test excludes labels and input handling.
To compare both renderers at the same resolution, run
`HEADLESS=1 GPU=1 WIDTH=1920 HEIGHT=1080 PIXELS=3500000 RENDERER=webgl node sizing/motion.cjs film film`
and repeat with `RENDERER=canvas`. These settings deliberately raise
the preview pixel budget for the benchmark. In the viewer, append
`?renderer=canvas` before the hash to disable the WebGL pass.

On Linux, `node sizing/measure.cjs` serves the viewer on loopback and
samples Chrome process memory above a blank page, the JS heap, frame
intervals and model coverage. Set `STRESS=1` to measure memory over
five more tours of the tree, globe and leaf. Both modes use desktop
Chrome with a phone viewport.

## Tests

The Pages workflow checks the bundle, models and a selection of browser journeys before deploying.

Run `node --test tests/atlas.test.cjs` to check the live models and camera
without a browser. The weave tests run separately with
`node --test archive/cloth.test.cjs`. No packages are required. After bundling, run
`node --test tests/browser.test.cjs` for the optional integration checks. These
use `playwright-core` and Chrome. Set `CHROME` to the browser executable if
it lives elsewhere than `/usr/bin/google-chrome`. Without `playwright-core`
the browser checks are skipped. To run them without installing packages in
the checkout, use a temporary directory.

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" playwright-core
export NODE_PATH="$tools/node_modules"
python3 bundle.py
node --test tests/atlas.test.cjs tests/browser.test.cjs
```

Set `ATLAS_URL` to a running copy of the atlas to test the hosted files instead.

For visual comparisons across scales, see the
[frame capture instructions](../ENGINE.md#comparing-two-builds).
