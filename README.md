# Powers of Ten · Paper, cloth and a leaf

**[Open the atlas](https://antoine-levitt.github.io/powers-of-ten/)** · [Leaf](https://antoine-levitt.github.io/powers-of-ten/#leaf) · [Cloth](https://antoine-levitt.github.io/powers-of-ten/#cloth) · [Paper](https://antoine-levitt.github.io/powers-of-ten/#print)

On a phone, pinch to zoom or double-tap and hold the second tap.
Slide down to zoom in and up to zoom out. Two quick taps zoom in 3×.
The bottom button names the scene. Tap it to inspect the point at the centre
or the pin. A checkerboard marks unfinished detail. The same symbol appears
beside the scene name when the point falls in one of these areas.
A single tap on the map only dismisses details.
Flick, pinch or slide quickly and the view coasts when you let go.
To stop precisely, pause before lifting or touch again to brake.
The device’s reduced motion setting disables inertia.
On a computer, scroll over the point you want to explore. Click a caption
or its dot to inspect the labelled example. Choose **Read more** for an
explanation and a note on what the model simplifies. Close it to return to
the same point. All explanations are available offline. Optional links open
microscope images, 3D structures or a simulation in a new tab.

Labels point to one example of each visible structure. As you zoom or pan
slightly, they follow the same examples while there’s still room.
They disappear during larger movements and return when you stop.
Small or crowded features may be omitted. Tap the tag button or press **L**
to toggle labels. Select **Unfinished detail** above the ruler to toggle the
checkerboard independently. The browser remembers both choices.

## Running locally

Run `python3 -m http.server 8000 --bind 127.0.0.1` here and open
[localhost](http://127.0.0.1:8000/). For a single offline file, run
`python3 bundle.py` and open the resulting `atlas.html` in a browser.
GitHub Pages serves the source files from the root of `main`.
The generated bundle and reference PDFs stay outside Git.

## One viewpoint

Keep the viewpoint fixed as you pan and zoom. Different instances can face
different directions. A natural opening, a frayed end or a tear can reveal
what lies underneath. If a feature stays hidden, explain it in the guide.
The drawing can still fade a surface to show the inside of a cell.

Compare the same spot on the [intact](https://antoine-levitt.github.io/powers-of-ten/#leaf/intact)
and [torn](https://antoine-levitt.github.io/powers-of-ten/#leaf/torn) leaf.
The buttons switch versions without changing position or scale. Find the
pore just left of centre. On its right, the skin has peeled back farther
than the tissue below. A strip of spongy mesophyll is visible between the
two torn edges. This is a local illustration. The overlapping layers and
ragged outlines are invented. The [leaf anatomy reference](https://openstax.org/books/biology/pages/30-4-leaves)
describes the tissues. Reset returns to the intact leaf.

## A leaf
The atlas opens on a backlit leaf about 6 cm long. Zoom in anywhere
on the blade. A network of veins comes into view, then a sheet of
interlocking cells. The surface becomes transparent to reveal the cell
interiors. Choose **Explore** for shortcuts to individual views.

- Start on the [surface](https://antoine-levitt.github.io/powers-of-ten/#leaf/surface),
  then try the [epidermis](https://antoine-levitt.github.io/powers-of-ten/#leaf/epidermis).
  A slit with two green cells on either side is a
  [stoma](https://antoine-levitt.github.io/powers-of-ten/#leaf/stoma).
- Pick a green oval in either guard cell. Zoom into a dark band until
  it separates into a stack of thylakoids. Look inside one membrane.
  The small heads and tails represent lipids.
  The amber clusters hold green pigments. Choose **Find chlorophyll**
  in the inspector, then **See magnesium** in the pigment's details.
  Open [chlorophyll](https://antoine-levitt.github.io/powers-of-ten/#leaf/chlorophyll)
  or [magnesium](https://antoine-levitt.github.io/powers-of-ten/#leaf/magnesium)
  directly.
- In the [cytoplasm](https://antoine-levitt.github.io/powers-of-ten/#leaf/cytoplasm),
  follow a blue actin filament or zoom into a ribosome to see its two
  subunits. This illustration repeats every 800 nm.
  The [actin helix](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968159/)
  and [plant ribosomes](https://pmc.ncbi.nlm.nih.gov/articles/PMC3585428/)
  are simplified. Spacing and abundance are invented.
- Stay in the slit between the two cells. Zoom in until the air resolves
  into particles. Pan to the edge of the opening at any intermediate scale.
- Pick a [line between two interlocking pavement cells](https://antoine-levitt.github.io/powers-of-ten/#leaf/wall). Look for
  two pale walls with a gold seam. Inspect each region to identify it.

![Four fields centred on the same point in one chloroplast](leaf-preview.jpg)

### Water in the leaf

The same water model appears in vacuoles, in the matrix of a
[mitochondrion](https://antoine-levitt.github.io/powers-of-ten/#leaf/mitochondrion) and
[inside thylakoids](https://antoine-levitt.github.io/powers-of-ten/#leaf/water).
It uses a 4.8 nm square of randomly placed, face-on molecules with a minimum
O–O separation of 0.266 nm. The O–H length and H–O–H angle come from the
[NIST gas-phase geometry](https://cccbdb.nist.gov/exp2x.asp?casno=7732185).
The layer illustrates the bent shape of a molecule. It omits solutes,
intermolecular forces and motion.

### What is measured?

The blade is an AI-generated image. Its assigned scale is illustrative.
We trace its outline, approximate the midrib and use colour to estimate
where the smaller veins are. The microscopic model represents a typical
lower epidermis. A 624 × 528 µm field repeats across the blade, including
over the veins and petiole. The view stays on the underside as you zoom,
so the tubes inside the veins remain hidden.

[Tolleter et al. (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10988163/)
use five chloroplasts per guard cell, roughly 4 µm in diameter (§4.4.4).
They model a guard cell with radii of 7.5 and 3 µm (§5.5) and report a
mean wall thickness of 150 nm for pavement cells.
The drawing shows all five chloroplasts in each guard cell at once. Positions,
orientations, colours, the number of stacks and the cut through each organelle
are illustrative. The two sides of each shared wall have their own 150 nm
layer. I gave the [middle lamella](https://pmc.ncbi.nlm.nih.gov/articles/PMC10095952/)
a width of 34 nm and used a texture to suggest cellulose.

The grana borrow their 15.7 nm repeat and approximate widths from
[Daum et al. (2010), Fig. 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC2879734/)
on spinach chloroplasts. The 4 nm membrane, 4.5 nm lumen, 3.2 nm stromal
gap, straight connections between stacks and lipid packing are drawing
choices.

### Light harvesting

The amber clusters repeat one subunit of LHCII, the light-harvesting
antenna of photosystem II. [Liu et al. (2004), PDB 1RWT](https://www.rcsb.org/structure/1RWT)
report a 2.72 Å spinach structure with 14 chlorophylls per subunit.
Each amber bead marks a resolved protein Cα site in chain A. We bring
four chlorophylls to the front of the drawing, a at sites 610, 611 and
612 and b at 607. The coordinates and bonds within each pigment come from
the deposit. The ball sizes, side view, stacking order, orientation and
spacing of the copies in both drawings are illustrative.
Projection can shorten bonds or hide atoms. Hydrogen atoms are omitted.

The small coordinate file is part of the checkout. To regenerate it, download
[1RWT.pdb](https://files.rcsb.org/download/1RWT.pdb) and run
`python3 extract_lhcii.py /path/to/1RWT.pdb`. No download is needed at runtime.

### Missing detail

[Zoom into a nucleus](https://antoine-levitt.github.io/powers-of-ten/#leaf/nucleus)
to see the checkerboard. The darker round body inside it is the nucleolus.
Zoom into a ribosome until you can see individual water molecules around
it. The unresolved ribosome is checked while the water stays clear.
Open a point’s details to see what is missing. **Explore** lists unfinished regions. The camera can keep zooming through them.

A model can declare `modelCoverage({nucleus:[2, 'Nucleus', 'Chromatin is missing.']})`
and return `todo: coverage.at('nucleus', level)` from the relevant geometry
test in `inspect`. The first value is the earliest local level at which the
omission matters. The same record supplies the badge, inspector and
specimen list. Call `markIncomplete('nucleus', path)` after painting the region
and before painting any resolved structures inside it. Remove the entry
and its uses once the detail exists.

## Air in the gaps

Air fills the pore and the 44 µm openings in the weave. At 100M× on cloth
you can easily land between molecules. Open the details and choose **Find a molecule**
to centre a nearby particle at the current magnification. This is optional.
The camera stays put during ordinary inspection.

The frozen projection uses a 20 nm slice at 293.15 K and 1 atm, with
p/(kᵦT) ≈ 0.025 particles/nm³. It repeats after 96 nm in either direction.
Orientations are isotropic. The ideal gas has no excluded volume and
particles can overlap in projection. The blue, red and violet spheres
are symbols. The [dry mixture](https://www.noaa.gov/jetstream/atmosphere)
is rounded to 78% nitrogen, 21% oxygen and 1% argon. Water vapour, CO₂
and flow through the pore are omitted. The internuclear distances come
from NIST for [N₂](https://cccbdb.nist.gov/exp2x.asp?casno=7727379&charge=0)
and [O₂](https://cccbdb.nist.gov/exp2x.asp?casno=7782447&charge=0).

## Paper and cloth

Pick the edge of the sun and choose **Zoom in 10×** twice. Move sideways
to a gap in the ink. Pick it, zoom out, then zoom back in. The ring marks
a fixed point on the paper. Scrolling and pinching zoom around the pointer
or fingers. The + and − keys zoom around the ring, or the centre if nothing
is selected. The reset arrow and Home return to the starting view.

Choose **Woven cloth** in the top left, or open the [cloth directly](https://antoine-levitt.github.io/powers-of-ten/#cloth).
At 10×, inspect a crossing and trace the top thread. Dashes connect the visible
sections where another thread passes over it. Drag along the thread to follow
it beyond the original point. Stop tracing or press Escape to return.

Keep zooming on the cloth. At 100M×, inspect a carbon, a hydrogen or a bond.
**Show chain repeat** follows one chain and frames two successive CH₂ groups.
Tap **Explore** for model notes.

![One repeat of a polyethylene chain at 100M×](atomic-preview.jpg)

Paper and cloth occupy the same 153.6 × 102.4 mm rectangle. A thread spacing
and an ink screen pitch each measure 400 µm. Switching keeps the same view
within the common range. The print stops at 1000×, so switching to it from
a deeper view zooms out around the selected point or centre.

## What is inside this cloth?

I chose highly drawn ultra-high-molecular-weight polyethylene (UHMWPE).
The swatch is invented. In particular its colours do not identify a real
fabric. The cutaway is a model of an ordered region of the polymer.

- [Ivan’kova et al. (2022), §3.3](https://doi.org/10.3390/polym14214771)
  describe 10–20 nm microfibrils, bundles and the alternation of ordered
  and disordered regions.
- Here a microfibril is 30b ≈ 14.8 nm wide. A bundle spans 24 of them.
  Those counts, the colours and the longitudinal shading are drawing choices.
  We show one row of chains across the width, with no attempt to predict
  the local disorder, voids, chain ends or dye molecules.
- [Kurita et al. (2018), table 2](https://doi.org/10.1021/acsomega.8b00506)
  give the 300 K lattice parameters a = 7.417 Å and b = 4.939 Å and the
  fractional coordinates we use, measured on deuterated polyethylene. We
  represent D by H. The 300 K row omits c, so the model uses the room
  temperature value c = 2.534 Å in the same table.
- In crystal coordinates the chain runs along c. From one CH₂ group to
  the next, (x, y, z) becomes (−x, −y, z + c/2). The drawing projects
  (x, y, z) to (y + 0.55x, z + 0.49x) to separate the two hydrogens.
  The gold rectangle spans b × c in this projection. The other chain of
  the orthorhombic unit cell lies outside the row. The inspector computes
  bond lengths in 3D. Sphere radii are symbolic.

## Checking continuity

Press **V** or choose **Compare this patch** in Help. The two images show
the same square at the selected point (otherwise the centre). One is drawn
directly. The other is built from four adjacent tiles at twice the resolution,
then averaged back down. This works in both leaf views, on paper and on cloth.

![Cloth at two sets of four magnifications before and after the change](transitions.jpg)

Use the browser console to sweep a range of scales. Coordinates and pixel
sizes are in metres. The example uses 49 scales at each of two locations
on the cloth. Each field is 192 pixels square.

```js
for (const [x,y] of [[.0768,.0512],[.061283,.043329]]) {
  const rows = await checkContinuity({id:'cloth', x, y, steps:48})
  console.table(rows.sort((a,b)=>b.error-a.error).slice(0,5))
}
```

- `z` is log₁₀ magnification, relative to a 1366 px wide view of the swatch.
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
const {target} = specimens.leaf.scene.views.magnesium()
console.table(await checkContinuity({
  id:'leaf', ...target, pixel:2.5e-10, steps:0, sameField:true
}))
```

For each new specimen, decide which fine features contribute to the
coarse view. Reduce their geometry or average their appearance before
inventing a coarse symbol. Keep lighting, colour and annotations separate.
Where the scientific representation changes, preserve landmarks and
explain the change. The comparison measures consistency, not accuracy.

## How it works

- `camera.js` maps metres to CSS pixels. The leaf views fit the whole specimen
  at 1×. Paper and cloth fill the window and crop as needed. A 10× increase divides the width by ten.
  The camera centre stays within the specimen rectangle.
- `viewer.js` handles gestures, inspection and the ruler. One scene is
  active. A new route cancels unfinished image requests. After the new scene
  is ready the viewer drops the previous model, renderer and inspection
  callbacks. A 48 MiB least-recently-used cache shares decoded source images
  across visits. This budget counts RGBA pixels. It excludes the active
  model, frame buffers, temporary images and browser caches.
- `detail.js` keeps two choices separate. Use `refinement` for the
  continuous change of representation with log magnification. Pass CSS
  pixels per physical unit, regardless of device pixel ratio. Use
  `filteredImage` for the raster resolution, passing the actual number of
  device pixels across a stamp or texture period. The renderer generates
  smaller images by successive 2× reductions and keeps the model's original
  origin and period. Water, air, chlorophyll and the polymer cutaway all
  use this filter.
- `camera.js` also provides `interactiveRenderer`. Supply a drawing function
  that accepts a target context, viewport, pixel ratio, optional trace and
  preview flag. Any coarser preview must preserve the camera and model.
  The viewer caps motion previews at 420,000 pixels by default. It draws
  at full resolution after 75 ms of inactivity or at the end of an
  animation. Optional warm-up tasks run in idle time where supported.
- `print.js` constructs four screens and a repeating 3.2 mm square of fibres
  from fixed seeds. An inspection queries the full geometry, even at 1×.
  Dimensions and colours are illustrative. The image supplies colours,
  and tells us nothing about the actual paper or ink.
- `renderer.js` blends the illustration into a raster of circular dots.
  Closer in, stamps and then vector paths use the irregular contours from
  the model. The same fibre ribbons are drawn into a repeating texture
  and redrawn as paths at high magnification. At low magnification, a
  point near a dot boundary may look different from its inspection result.
  Paper uses a 320,000 pixel motion budget. Packed bins hold the four
  halftone screens. Only the visible dots become JavaScript objects.

- `cloth.js` defines a plain weave, a repeating colour sequence and
  48 idealised surface fibres per cylindrical thread. The thread and fibre
  numbers follow the yarn under each crossing.
- `weave.js` renders the two crossing orientations with the same angular
  coordinates used for picking. At low magnification it repeats one swatch.
  At higher magnification it caches crossings by colour pair and orientation.
  The coarser views average the fine crossing textures in 2× steps.
  Only 16 of the 384 px tiles and six of the 1024 px tiles are retained.
  Reductions have their own keys so evicting a parent leaves them intact.
- `polymer.js` defines the crystal geometry, local frames and picking.
  The cutaway uses a fixed direction per yarn approximating the fibre tangent
  at its crown. It does not bend the crystal to match every projected helix.
- `cutaway.js` clips the local pattern to the exposed parts of each yarn.
  Bundles and microfibrils contribute translucent highlights and shadows.
  Dye colour fades independently. A sum of soft bumps at projected atomic
  sites gives the chain surface its shading. Its longitudinal average gives
  the ridge seen before individual repeats resolve. This surface is a
  visual convention and carries no electronic structure information.
  It reduces coordinates modulo each texture period before drawing. The
  camera and picking keep double precision throughout. This avoids passing
  offsets of tens of billions of screen pixels to Canvas.

- `air.js` shares a seeded particle sample between rendering, picking and
  explicit navigation in the two gas regions. Each specimen clips it to
  the exposed area.
- `regions.js` provides local coordinate transforms and the coverage registry.
  `antenna.js` places copies of one LHCII model in each visible stack.
  The same transforms carry pigment positions into the viewer and map a
  tap back to the original atomic sites.
- `blade.js` traces the outline and draws the uncut surface. `pavement.js`
  generates the shared walls and organelles. `leaf.js` shifts each view
  to a nearby frame in µm and maps inspection targets back into metres.
- `guide.js` holds a short description, a longer explanation and a model
  note for each topic. An inspection returns the topic key, optionally
  with an observation about that particular instance. The same element
  can have different explanations in a pigment, water or a plastic fibre.
- `margin.js` shares the paths of the tear and the exposed cells between
  rendering and inspection. The chloroplasts use the same model as those
  in guard cells.
- `leaf-cells.js` specifies the organelles and `epidermis.js` draws them. `water.js` and
  `cytoplasm.js` each share geometry between picking and rendering.
- `epidermis.js` uses the blade image for transmitted light while the
  surface relief appears. That illumination fades in the cutaway. At
  cell scale the cached and live views share the same organelle geometry.
  Membrane lanes resolve according to the screen spacing between sacs.
  At very high magnification a stroke covering the whole field can be
  replaced by a local fill. Atoms and labels use the same positions at
  every sampling rate.
- After changing the cell geometry or colours, run `node bake-leaf.cjs`
  to rebuild `relief.webp` and `tissue.webp` from the same paths used at
  high zoom. This needs the browser test dependencies below. Run
  `python3 bundle.py` afterwards to refresh the standalone viewer.

The viewer still assumes a rectangular extent and an inspector
with colour swatches. To register another model, see `specimens` in
`viewer.js`. Each renderer cancels its pending redraws when the user
switches away. Switching between scenes of equal dimensions preserves the
world point and clamps the zoom to the available range.

Run `node --test atlas.test.cjs` to check the weave, crystal, air, chlorophyll, coverage and camera
without a browser. No packages are required. After bundling, run
`node --test browser.test.cjs` for the optional integration checks. These
use `playwright-core` and Chrome. Set `CHROME` to the browser executable if
it lives elsewhere than `/usr/bin/google-chrome`. Without `playwright-core`
the browser checks are skipped. To run them without installing packages in
the checkout, use a temporary directory.

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" playwright-core
export NODE_PATH="$tools/node_modules"
python3 bundle.py
node --test atlas.test.cjs browser.test.cjs
```

Set `ATLAS_URL` to a running copy of the atlas to test the hosted files instead.

On Linux, `node sizing/measure.cjs` serves the viewer on loopback and
samples Chrome process memory above a blank page, the JS heap, frame
intervals and model coverage. Run `STRESS=1 node sizing/measure.cjs` for
20 extra scene switches and an assertion that only the active scene is
retained. Both runs use desktop Chrome with a phone viewport. Measure
on the target device before drawing conclusions about phone performance.

## Artwork

[blade.webp](blade.webp) was made with the built-in image generation tool
and encoded as WebP. The prompt was

> Create a single isolated photorealistic botanical macro photograph cutout asset for a scientific zoom atlas. Portrait orientation. One absolutely beautiful healthy fresh broad green dicot leaf, seen from below, perfectly straight on, flattened nearly parallel to the camera. Entire leaf silhouette fully inside frame, tip pointing up, small natural stub of petiole at bottom. Broad ovate blade, subtly scalloped slightly toothed edges, slightly asymmetric, fills practically the entire canvas with narrow safety margin, about two-thirds as wide as long. Main pale luminous midrib gently arcs up just LEFT of center at its midpoint, nice arching branching lateral veins, fine reticulate veins and tiny translucent areoles, very detailed subtle cellular texture in between. Shot against the light, sunshine transmitted through the blade from top left, inspiring radiant chartreuse highlights at the thin rim and warm yellow-green patches alternating with rich darker emerald green areas, dimensional delicate vein ridges, high local contrast, infinitely sharp focus stacking, realistic organic imperfections. Natural history museum quality. The underside, hairless. No dew, no watermark, no holes, no other subjects or text, no glow outside the leaf, fully transparent background.

[coast.png](coast.png) was generated with the built-in imagegen tool using the following prompt.

> Use case: illustration-story. A single gorgeous vintage coastal travel print, landscape 3:2, full bleed edge to edge, absolutely NO text or border. Crisp original midcentury French screenprint meets Japanese woodcut. Luminous, beautifully composed, graphic, bold flat shapes with fine hand-cut detail. Looking out across a wide glittering turquoise and deep Prussian blue bay towards a distant horizon at 56% height. A huge perfectly circular vermilion orange setting sun centered at 39% across and 38% down the page, in a pale warm butter cream and apricot sky with a few long thin stylised horizontal clouds. Three tiny dark gulls in flight. To the right, a striking ivory lighthouse with red bands and a red cap, small lantern and railings, standing on a rugged golden ochre and dark navy rocky pine-covered headland, lighthouse centered 69% across, its top 23% down. Layered blue shadowy mountainous islands recede in the distance from the left. One small elegant sailing boat with bright ivory sails left of centre on the water. Glorious broken orange sun reflection, rhythm of thin horizontal ivory and teal ripples in the sea. Dark midnight blue and teal windswept pine boughs and coastal grasses frame the very bottom corners. Confident limited palette, deep inky shadows, tactile subtle printed textures, lots of serene open space, a collectible art print. No poster mockup, no letters, no watermark, no frame.
