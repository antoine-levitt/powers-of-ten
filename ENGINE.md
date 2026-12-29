# Adding a landscape

The first question is what someone should be able to compare at the same
scale. On the [shore](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-shore),
oxygen belongs to a discrete molecule on one side and to a crystal on
the other. This gives us a reason to keep both sides of the waterline in
the same view.

## What has to stay fixed?

* During a gesture, the point under the fingers, a pin, its measurement and
  the ends of label lines must agree. Keep the same geometry when changing
  resolution. It is fine to change the lighting or drop unresolved detail.
* On a return visit, the location, material, useful scale and scientific
  example matter. A named example must still work. Matching every grain
  or molecule is optional.
* Keep distance in metres in the scene. The camera reports metres per
  CSS pixel. The device pixel ratio only changes the drawing resolution.
  Pick a nearby origin before doing arithmetic on atomic positions.

## Implementation

| Decision | Current example |
|---|---|
| Which model is active? | `earth.js` combines a coarse map with local examples in the woodland and on the Namib coast. |
| Where is the boundary? | `shore.js` defines one signed test for land. The waterline is its zero contour. At grain scale it bends according to the nearest seed. |
| What is the parent scene? | `context(pixel,point,span)` describes the surroundings. `inspect(point,pixel,level)` describes one selected feature. Selecting a feature leaves the parent alone. |
| Which features are worth labelling? | `labels(camera)` supplies candidate points on narrow features. The layout also probes the screen and tries to retain existing examples. |
| Where does fine detail come from? | `desert.js` gives each grain a rotation. Drawing and picking use opposite transforms. The shore reuses the same grains, quartz and water as other scenes. |
| How does the reader check a claim? | A measurement gives an axis and two distances relative to the pin. The inspector explains the quantity. The longer article describes the assumptions and links to the data where possible. |

The atlas renderer in `src/engine/renderer.js` connects the globe, the
specimen artwork and the atomic view. Each layer draws its own content.
For Earth, `globe.plan(point, pixel)` chooses the local model and computes
the terrain opacity over the satellite image (`mix`), the map opacity
over local detail (`region`) and the reference specimen opacity
(`reference`). It also decides whether the worker can replace a whole
frame. The cache uses `frame` to distinguish incompatible drawings.

At regional scales `landscape.js` samples the global map at each drawing
point. The inspector uses the same function. The `regional` function in
`earth.js` controls the transition into a close-up of one material.
Keep procedural features anchored in world coordinates during this blend.
The town, woodland and fields in the farmland view test the boundaries.

The camera, satellite imagery and terrain sampler share a gradually
flattening projection. The common thresholds are in `earthScale`.
A regional bookmark can skip the full globe when the regional tiles
cover the viewport. In the satellite blend the last terrain pass can
be reused when a tile finishes decoding. Release the satellite textures
when leaving the map, even if an existing crop covers the new view.

At a coast, drawing the material under the centre across the whole
screen can put dunes under a sea label. Keep using the terrain sampler
until the camera enters the local material frame. The sand sampler in
`desert.js` serves both the mixed map and the closer view.

For fields and forest, the gesture anchor establishes a local origin before
the plant is visible. Keep that origin for subsequent frames of the gesture.
The terrain raster draws the plant after each blit, including the deferred
high-resolution pass. Otherwise that pass would erase the plant.

The distant field and the close-up share a planting grid. The raster
samples the distance to the nearest stalk. At closer scales `tree.js`
enumerates the visible grid positions and draws a rosette at each one.
The row and column select its shape and small displacement. For forest
the local stand uses a staggered grid with three cached crown shapes.
Drawing and picking both translate the viewport into each plant's frame.
A camera retains its nearby stand through a short excursion above the
canopy. A return from farther away can generate a different stand.

The large map chooses a setting. Within a setting the visible materials
can vary from point to point. Usually the hard part is deciding which
physical features have to survive a transition. A photograph can supply
colour and light. A boundary that must stay measurable needs geometry.

## Regions inside a scene

Suppose a vessel passes in front of muscle. The model supplies the
centreline, width, material and local origin. The engine can answer
both “what did I touch?” and “which layers might enter this view?”
The same questions arise on the forest floor with a twig over soil.

[regionStack](src/engine/regions.js) takes opaque layers in paint order.
A layer has a filled Canvas `path`, optionally an even-odd `rule`, or a
round stroke with full width `extent`. An optional `clip` restricts it to
a parent outline in the same frame. A layer without a path fills the frame.
Other properties belong to the model.

```js
const stack = regionStack([
  {material: muscle},
  {material: blood, path: vessel, extent: diameter}
]);
const selected = stack.at(x, y)?.material;
const view = stack.visible(x, y, Math.hypot(width, height) / 2);
```

All lengths here use the same local unit. The returned `view.layers`
are in paint order. Only `view.base` has been proved to cover the disc.
Layers behind it can be skipped. With no base the parent remains visible.
A single partial layer still needs its mask. For patterns already rendered
in device pixels, `paintField` transforms the mask into the pattern's frame.
The model still controls shading, transitions and which child gets drawn.

For a custom shape, `regionStack(layers, coverage)` calls
`coverage(layer, x, y, radius)`. Return −1 for a miss, 1 for full coverage
and 0 for uncertain or partial overlap. A zero radius is a point query
and needs a definite answer. [Forest fields](src/forest/fields.js)
use this to avoid expensive stroke tests on large views.

For repeated objects, [visitGrid](src/engine/detail.js) visits centres
in a rectangle, in row order. Its half-extents include the maximum
radius and displacement of a cell. Seed variation from the grid indices.
Use the same visit for inspection with a zero-size viewport and the same
margin. See [kidney](src/human/kidney.js) for the reflected case.

The browser tests named `region stack`, `organ boundaries` and `a tissue tip`
check point selection, occlusion and pixels shared by overlapping views.
The comparison routes `heartWalk lungWalk kidneyWalk leafWalk` exercise
off-centre zooms through these models.

## Adding a scene

Start with `city.js`. Its block geometry determines the visible surface,
the inspection target and whether the close view contains a garden.
The file also holds named views and guide entries. The map in
`landscape.js` decides where to call the block sampler. `earth.js`
registers the scene and includes its views and articles.

A model supplies `context(pixel, point, span, sample)` and, for selectable
details, `inspect(point, pixel, level)`. The renderer calls
`paint(ctx, viewport, dpr, centre, alpha, moving, child)`. Set `mapOnly`
for a model drawn entirely by the map. With `closePixel`, the terrain
fades out between seven times that pixel size and the specified size.
The same blend controls regional labels. Use `mapAbove` for a hard switch
to the map at a given pixel size. A model can supply `raster(pixel, point)`
to request the smaller gesture budget for expensive drawings. Override
`previewBudget(pixel, point)` only if a measured cost warrants it.

For local labels, set `maxLabelPixel` and optionally supply `labels(camera)`
for candidate points. The default label uses the inspection result.
`landmark` can name a feature that spans the regional and local views,
such as a roof. Keep physical thresholds next to the geometry they describe.

## Changing the view

Each camera creates its own `scene.navigation()` if the scene supplies
one. The camera converts CSS pixels to metres and back. The navigation
functions operate on signed offsets in metres, with positive y down.

* `world(centre, dx, dy, pixel)` finds a point under the pointer.
* `offset(centre, point, pixel)` projects that point back. Labels, pins
  and both endpoints of a measurement use this projection.
* `place(centre, point, dx, dy, pixel)` returns a new centre that keeps
  the point under the pointer as the scale changes.
* `minSpan(point)` optionally gives the smallest useful field width at
  the pointer. Return metres across the short side, or zero to keep going.

Use `camera.move` for gestures, including their inertia, and `camera.place`
for absolute destinations such as saved views. Only an approach uses
`minSpan`. A patch of empty sky at the edge of a moon should never change
the scale of a drag. The navigation method `limit` still enforces the
available coordinate range and sets up the atomic frame for either call.

The default drawing frame is the tangent plane. A different projection
can supply `viewport(camera)` with `min`, `max`, `pixel`, `site` and a
`frame` key. Change the key whenever translation and scaling of the last
preview would give an incorrect image. The renderer must draw in the
same projection. The rotated camera test in `tests/atlas.test.cjs` exercises
the coordinate contract independently of a particular illustration.

The Solar System uses a plane centred on Earth. Panning changes the
position on that plane. A separate point on the globe records which
longitude and latitude face the viewer. Keep that point when switching
bodies or restoring a link. At `earthZoom` a point on Earth passes back
to the globe's projection. The opening view can stay at `earthZoom`
when a wider scene changes `minZoom`.

The positions in `src/space/bodies.js` are in metres. Drawing, hit testing
and gesture snapping share the marker visibility rule. At Saturn a metre
is still distinguishable in these coordinates. A molecule is not.
The ring sample switches to a local origin before the field is 1.25 m
wide. Its address stores the sample offset, the ring origin in orbital
coordinates and the facing point on Earth separately. Subtract the origins
before adding local offsets. The atomic frame can then wrap either a ring
fragment or an Earth specimen without knowing what lies above it.

Keep the high-resolution planet textures incremental. The interactive renderer gives them time
slices and synchronous captures can finish the same generator directly.

## Sharing a location

A version 1 link records the shorter screen dimension in metres, a
point and any local coordinate frames. `scene.address.encode(point)`
returns the point followed by named frames. `decode(span, frames)`
validates them and returns a function that places a fresh camera at the
requested zoom. An invalid address returns no function.

Register a local origin in `earth.js` so gestures and links construct it
the same way. A planted field records the landing point used to select
its planting grid. `withAtoms` extends the parent address with a separate
offset measured from the atomic origin. Keep that offset separate all
the way through decoding. Adding it to a planetary coordinate can lose
the entire displacement to rounding. An enclosing scene can delegate
Earth addresses in the same way. The search box only handles link syntax.

The house uses one `block` frame with an origin on the table. Older
`room` links also resolve to this frame. Derive roof visibility from
the physical width of the short screen side each time the camera moves.
The footprints in `src/earth/house.js` determine which surface owns a
point and where to clip each drawing. Test a boundary by panning across
it in both directions, sampling the drawing on either side and reopening
the link on a screen of a different width. A correct label alone can
hide a broken transform in the neighbouring drawing.

## Reusing an entire specimen

On the [young tree](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-tree)
the attachment point of a leaf is the base of its stalk. Each leaf has a
translation and a rotation. Its physical size stays fixed so the scale of
the cells stays fixed too. `tree.js` draws a small illustration of each
blade until the surface becomes visible. It then renders the existing
leaf model in a shared scratch canvas, rotates the result into place and
clips it to the same outline. `elementText` compensates for that rotation.

Picking walks the objects under the point in reverse drawing order.
The first opaque shape wins. A shadow never counts as an object. Map a
point into leaf coordinates for inspection, and map label anchors back
out. The browser test follows a chlorophyll molecule on three leaves and
checks the projected image as well as the reported atom.

## Drawing budget

Use a repeated, filtered tile for a homogeneous material. Use a generated
field for a feature with a meaningful position, such as a crest. Use a
clip where two materials meet. Generate only what is visible.

The page and worker share `terrain.bounds` for the physical rectangle
and `mapQuality` for the sampling policy. For regional views the camera crops the last usable image
while `land-worker.js` starts the next pass. It draws a synchronous
preview of roughly 24,500 samples only when the old image no longer
covers the viewport or would be stretched too far.

Between 0.04 and 24 metres per CSS pixel the worker first sends a
36,000-pixel preview if the final frame exceeds 72,000 pixels.
Both previews approximate land cover within
blocks whose corners agree.
Mixed blocks get individual samples. Small features may appear only
in the following passes, which evaluate each pixel independently.
Those passes can reach 92,000, 420,000 and 1,650,000 pixels including
the margin. Picking always samples the underlying terrain directly.
Small canvases skip redundant passes. Only complete frames transfer
back. The camera can crop a sharper frame while its bounds still cover
the viewport. After 75 ms at rest, a crop from a different scale or
projection centre triggers a fresh pass. A new job can replace an older
one between batches of rows.

The standalone build embeds the worker and its dependencies as a blob.
If workers are unavailable the renderer can still sharpen a settled view.
During the satellite transition the worker can still draw the terrain
while its opacity is at least 25%. The main thread adds the satellite
image to each complete pass at the complementary opacity. This avoids
stretching a low-resolution terrain preview through the transition.
Other blends, close specimens and exports use the main thread.

## Checks for another scene

Include a named example in `landscapeViews`. The scale sweep in
`tests/atlas.test.cjs` must encounter every registered model. It checks
layer coverage, worker eligibility and local address restoration.

1. Open a named example directly on a narrow phone and a wide screen.
   Pan off the centre before zooming. Keep a pin beside a boundary.
2. Select both sides. Check the titles, the article about the surrounding
   scene and the article about the point. Check where both ends of a
   measurement land after a zoom.
3. Reverse direction during refinement. Switch subjects before an asset
   arrives. Check for late frames, unexpected downloads and missing pixels.
4. Distinguish a measured reference value from a value computed on an
   invented shape. Record both in the guide. If the geometry cannot
   support a measurement, omit the line.

The [tide pool](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-pool)
tests an enclosed material. On a horizontal line through the pool, the
sequence is ocean, sand, water, sand. A material mask accepts several
intervals per row and skips a layer that lies entirely outside the view.
An irregular outline can be split into several such bands. The harder
case still to test is a translucent third material that obscures part of
a boundary. Which layer should the inspector select?

## Below the molecular drawing

The Earth scene keeps its molecular limit in `scene.maxZoom`. The interactive
camera asks its navigation model for a deeper limit. Molecular pickers
return `offsetAtom` in metres from the query point to the projected centre,
plus the drawing radius. Rotate these displacements through nested frames
with `rotateHit`. Translations leave displacements unchanged.

The inspector asks `camera.navigation.approach(point, hit)` for the next
zoom step. The navigation model applies the local limit and pauses at
the molecule and electron shells. A missing step hides the control.
Call `step.focus()` only on activation, as finding the selected atom
can require a neighbourhood search.

In `atoms.js`, `withAtoms` retains the gesture anchor as a coordinate origin.
A tiled search asks the existing pickers for nearby centres and checks
visibility at each centre. Tiles cache results during pans. The grid only
discovers candidates and does not quantize their positions. A heavily
occluded sphere can escape this sampling. Shells, inspection and labels
share the same list. Keeping local displacements separate from the parent
coordinates preserves precision through the nuclear view.

Particle counts, hit targets and drawing positions share one reference
model per entry. Use the `magnesium` and `hydrogen` comparison routes to
check both directions, including the special case of a one-proton nucleus.

## Comparing two builds

Use the Chrome and Playwright setup in [the development notes](docs/development.md#tests).
Keep both directories outside the checkout. Run the first two commands
before changing the renderer, then the last two after the change.

```sh
python3 bundle.py
node tests/journeys.cjs /tmp/atlas-before
python3 bundle.py
node tests/journeys.cjs /tmp/atlas-after-check /tmp/atlas-before
```

Append route names such as `city ocean` to the comparison command to
restrict it. Each stop saves a PNG and records the enclosing scene, point
topic and trail in `frames.json`. A changed topic or trail fails the run,
as does a mean absolute difference above 0.5 per RGBA channel on the
0–255 scale. Inspect both images when the change is intentional.

For a timed sample use `ATLAS_PROFILE=1 node tests/journeys.cjs /tmp/atlas-profile - junction lawn pine`.
The extra `profile.json` records each view link, horizontal span in metres,
first draw and median of three warm redraws in milliseconds. These are
synchronous Canvas 2D measurements at 390 × 720, including a one-pixel
readback. The first draw can include asset loading. The interactive viewer
uses previews and background refinement, so measure gesture latency separately.

The `coast` route crosses the satellite blend in both directions. The
`swell` and `dunes` routes cover the intervals between the map and the
first visible waves and dunes. Compare stops on either side of a change
of renderer. At the same scale a flat ocean is intentional, while a
flat city or a missing dune crest calls for investigation.

Use the same browser and machine for both builds. This checks settled
Canvas drawings, including a reversal and pan in the forest. The browser
tests exercise live gestures, caption layout and the WebGL path separately.
