# Powers of Ten

**[Open the atlas](https://antoine-levitt.github.io/powers-of-ten/)** · [Leaf](https://antoine-levitt.github.io/powers-of-ten/#leaf)

The atlas opens over Fontainebleau, south of Paris. Zoom at the centre
or press **+** repeatedly to follow a single point from Earth to the
magnesium in a chlorophyll molecule, then keep going to its nucleus.
Drag the globe to explore.
Try a [sandy shore](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-shore), the
[open sea](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-sea),
[desert](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-desert),
[city](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-city)
or [forest](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-woodland).

On a phone, pinch to zoom or double-tap and hold the second tap.
Slide down to zoom in and up to zoom out. Two quick taps zoom in 3×.
Press and hold a label or object to inspect it. The trail at the bottom
right describes the scene around the centre of the screen. Tap it to read
about that scene. For example, in the [magnesium view](https://antoine-levitt.github.io/powers-of-ten/#leaf/magnesium)
the current scene is Chlorophyll a. Choose **Inspect pin** in the article
to read about the magnesium atom.
A single tap on the map only dismisses details.
Release while moving to keep zooming for up to 1.5 seconds. The zoom
stays centred on the pinch midpoint or the start of the one-finger slide.
The zoom speed halves about every 350 ms, using the
[normal iOS scroll decay](https://reactnative.dev/docs/scrollview#decelerationrate).
Slower zooms and pans have a shorter glide.
To stop precisely, pause before lifting or touch again to brake.
Glide starts when the first finger lifts. Choose **? → Glide after zoom
or pan** to override the device’s reduced motion preference for gestures.
With glide disabled, zoom stops on release. Pinches beyond a
twofold change gain sensitivity, so a fourfold stretch zooms in 8×.
On a computer, scroll over the point you want to explore. Click a caption
or its dot to inspect the labelled example. Choose **Read more** for an
explanation and a note on what the model simplifies. Close it to return to
the same point. All explanations are available offline. Optional links open
the relevant measurements or molecular structures in a new tab.

The magnifying glass or **/** searches the atlas.
Select a result or press Enter to centre one example. The address identifies
the example, so reloading or sharing it restores that location. A search
for a whole scene, such as a stoma, frames it without placing a pin.

Labels point to one example of each visible structure. As you zoom or pan
slightly, they follow the same examples while there’s still room.
Over longer movements the captions fade as their anchors travel across
the screen. New captions fade in over 320 ms. Reduced motion disables the fades.
Small or crowded features may be omitted. The **?** panel explains how to interpret the illustrations.
Select **Unfinished detail** above the ruler to toggle the checkerboard.
The browser remembers this choice.

## Inside an atom

Compare [water](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-waterO/shells),
[quartz](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-atomSi/shells)
and [chlorophyll](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-atom).
As you zoom into a molecule, shell diagrams appear at the projected
centres of its atoms. The counts at the top describe the highlighted atom
nearest the centre of the view. Pan to another atom to switch between them.
The diagrams use common isotopes of neutral atoms, including for ions.
They omit the effects of bonding. Overlapping atoms whose centres are hidden
may be omitted.

- The [shell diagram](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-atom)
  counts electrons. Ring radii, electron positions and marker sizes are schematic.
- The [electron density](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-electronDensity)
  uses a spherical ground-state profile for hydrogen and approximate screened
  shells for the other elements. Contrast adjusts as the view narrows.
- The [nucleus](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-atomicNucleus)
  uses an estimated radius. Particles are packed into a flat diagram so each
  proton and neutron can be counted. One picometre equals 1,000 femtometres.

## Running locally

Run `python3 -m http.server 8000 --bind 127.0.0.1` here and open
[localhost](http://127.0.0.1:8000/). For a single offline file, run
`python3 bundle.py` and open the resulting `atlas.html` in a browser.
GitHub Pages serves the source files from the root of `main`.
The generated bundle and reference PDFs stay outside Git.

See [Adding a landscape](ENGINE.md) for the rendering and inspection conventions.

## One viewpoint

Keep the viewpoint fixed as you pan and zoom. Different instances can face
different directions. The drawing can fade a surface to show the inside of a
cell. Some structures will remain hidden from this viewpoint.

## Earth

The [globe](https://antoine-levitt.github.io/powers-of-ten/#leaf/earth)
uses NASA satellite imagery. The view of the [Paris Basin](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-basin)
blends into IGN aerial photography. Five illustrated views take over
as the [forest canopy](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-canopy)
comes into focus. The trees and the clearing are invented. The [image
credits and prompts](earth/SOURCES.md) give the bounds of each view.

The [farmland view](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-farm)
shows a town, woods and fields together. Try following a field down to
the rows of plants or moving into the town to see individual roofs.
A [snowfield](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-snow)
shows the transition from wind ridges to individual grains.

Natural Earth supplies coarse outlines of water and urban areas.
`earth/tones.py` extracts a brightness signal from the same Blue Marble
image used on the globe. `landscape.js` combines these inputs with latitude
and procedural variation. Field boundaries, tree crowns, snow, streets and
buildings are invented. The colour rules can mistake grass for crops and
bare ground for desert. Local scenes reuse representative materials.
The [crop rows](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-cropRows)
and [saplings](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-saplings)
both lead into the leaf model.
At close range you can pan from one plant to another. The spacing
between crop rows is 40 cm in the model. Snow shows H₂O molecules without an
ice lattice. The Fontainebleau woodland and Namib shore have their own
examples. Close-up textures can repeat, with a narrow overlap at the edges.

At ground level `earth.js` stores a geographic anchor and starts measuring
distances in the local sample. The camera can keep a subnanometre offset
without adding it to the radius of the planet. `globe.js` draws an orthographic projection with
WebGL 2 or a Canvas fallback. Near the forest it blends images on a local
plane. Each image has a fixed footprint and a low-resolution preview.
Higher resolution images load on demand from this site.

Starting on Earth or a landscape leaves the woodland and soil images
(1.17 MB together) unloaded until the camera approaches a forest. A jump
can reach the ground before the images arrive. In that case the atlas
draws the object outlines used for picking. A direct woodland or leaf
bookmark still loads the full background up front. The blade image is
needed at startup because its pixels also define the leaf geometry.

## Sandy shore

Three bookmarks point at the **same spot** on the
[coast of Namibia](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-shore).
Zoom in at the centre, or jump straight to the
[waterline](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-waterline)
and the [contact between water and quartz](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-contact).
Pan across the edge. Both materials stay in view. Click or long-press
to measure a feature. A little farther inland, the
[tide pool](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-pool)
has two banks. The water and quartz appear in opposite orders as you
cross them.

| Selection | What the line measures |
|---|---|
| Surf | Horizontal spacing of two invented crests, about 9 m |
| Tide pool | Width through the pin, 3.72 m at the centre of the model |
| Exposed sand grain | Width through its generating point |
| Oxygen or hydrogen in water | O–H bond, [0.958 Å in an isolated molecule](https://cccbdb.nist.gov/exp2x.asp?casno=7732185) |
| Silicon or oxygen in quartz | Distance to the equivalent site one unit cell away, [4.91 Å](https://som.web.cmu.edu/structures/S097-alpha-quartz.html) |

A crystal repeat is longer than a silicon–oxygen bond. Both atomic
drawings use the same ruler. The liquid consists of separate molecules,
whereas the solid has a repeating network of atoms.

Only the location is mapped. The shape of the beach, surf and film of
water are invented. The foam fades as we approach the liquid. The
boundary at atomic scale simply clips a projection of quartz against a
layer of pure water. We make room for whole water molecules. The model
cannot predict the chemistry or structure of the interface. Outside
the example patch the atlas reverts to its coarse map, sometimes abruptly.

`shore.js` defines a line in local metres. Its bends at grain scale
depend on the distance to the nearest sand seed. The same test drives
the water colour, microscopic clip, labels and point inspection. The
patch has a fixed origin so a nanometre pan never has to be added to
a geographic coordinate.

## Procedural desert

Start at the [sand sea](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-desert)
and zoom at the centre. Click or long-press a feature to inspect it.
The line measures the local spacing between crests along the wind or the
width of a grain along a horizontal line through its generating point.

| Sample | Scale used to build the model | Reference |
|---|---|---|
| [Dune](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-dune) | 100 m between crests | [USGS study of the Nogahabara dunes in Alaska](https://www.usgs.gov/publications/remotely-sensing-morphometrics-and-dynamics-a-cold-region-dune-field-using-historical) |
| [Ripples](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-ripple) | 10 cm between crests | [Wind ripples in Egypt](https://www.sciencedirect.com/science/article/abs/pii/S1875963711000073) |
| [Sand](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-duneGrain) | About 0.25 mm per grain | [Western Desert of Egypt](https://repository.si.edu/bitstream/handle/10088/20559/NASM_197937.pdf?isAllowed=y&sequence=1#page=6) |
| Quartz | 0.491 nm basal repeat | [Alpha-quartz cell and coordinates](https://som.web.cmu.edu/structures/S097-alpha-quartz.html) |

These scales come from different places. The map chooses where to put the
sand sea. All individual shapes and the direction of the wind are invented.
The numbers in the inspector are measurements of those shapes.

`terrain.js` supplies deterministic noise and a shared raster sampler.
An opaque procedural view first draws a preview. The full image is
assembled a few rows at a time and shown in one operation. Moving
the camera cancels the previous job. Exports and comparisons remain
synchronous. The dune mesh keeps just two rows per scale.

`desert.js` defines the ridges as curves of constant phase. Shading, picking
and the distance between crests all use that function. The grains are Voronoi
cells with a seed per 225 µm square. Each grain gets its own rotation of the
same quartz section. Grain boundaries and orientations follow world position.
The atomic pattern is anchored to the local sample, so approaching a grain by
another route can shift the exact position of the atoms. The model omits the
air between grains, and the surface relief gives way to a flat crystal section.

## Young tree

The [crown](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-tree)
has 1,267 leaves. On a [shoot](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-shoot)
you can see where the stalks join the stem. Inspect a leaf to measure
it from the base of its stalk to its tip. Zooming into a different leaf
rotates the anatomy with it. All leaves use one 6.1 cm example with the
underside facing up. The tree is invented and its branches lie in a plane.

The [leaf litter](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-litter)
beside the crown repeats every 1.28 m. Each [pine cone](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-cone)
has a spiral of overlapping scales. Zoom in on a scale to reach wood
fibres and stone cells. The pine needles, acorns, twigs, moss, pebbles
and soil reuse the microscopic models from the forest floor. Fallen
leaves change colour but keep the same cells as leaves on the tree.

## Forest floor

The [wide view](https://antoine-levitt.github.io/powers-of-ten/#leaf/woodland)
opens on a patch of forest floor. Zoom in on the green leaf to follow it
all the way to atoms. Zooming out from an existing leaf bookmark returns
to the same forest floor without switching specimens.

The objects around the leaf have their own microscopic models. Search
opens one example of each named structure. A point in a living cell might
lead to a chloroplast, a wall or a pocket of water, depending on where
you zoom.

| Object | Examples |
| --- | --- |
| Lichen | [Green algae among fungal threads](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-alga), chitin in the fungal walls |
| Soil | Sand grains, air pockets, [bacteria in a water film](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-bacterium), ribosomes and DNA |
| Moss | Shoots, midribs and [leaf cells with chloroplasts](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-mossCell) |
| Acorn | Woody cup, shell, seed leaves and [starch granules](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-starch) |
| Pebble | Quartz grains, trapped water, [etch pits](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-etchPit) and the crystal structures of quartz and hematite |
| Twig | Cork, exposed wood, [bordered pits](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-pit), cellulose and lignin |
| Pine cone | Scales, fibres and [thick-walled stone cells](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-sclereid) |
| Pine needle | [Sunken stomata](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-sunken) and surface wax |

The illustrations use repeated samples. The model assumes a dry needle,
a twig with patches of exposed wood and a sandstone pebble with hematite.
The crystal views project an ideal quartz unit cell and a layer of
hematite. The arrangements of the sugar units in starch and chitin are
schematic. The bacterial DNA and ribosomes use small samples of DNA
and RNA from plant structures to illustrate atomic detail.

The two WebP ground images are AI-generated illustrations. The central
image represents 24.6 × 16.4 cm. Soil continues beyond its edges to fill
tall screens. At high magnification, the area immediately around the leaf
resolves into air. The extent of that area is a drawing choice.

## A leaf

The leaf is about 6 cm long and lies underside up.
The surface becomes transparent at higher magnification. The model includes
pavement cells and pairs of guard cells around pores in the epidermis.

Inspection leaves the camera in place. The short description identifies the
structure and its role. **Read more** adds context that makes sense without
the illustration, then gives the assumptions and sources for this model.
Named URLs such as
[`#leaf/stoma`](https://antoine-levitt.github.io/powers-of-ten/#leaf/stoma)
still work as bookmarks.

![Four fields centred on the same point in one chloroplast](leaf-preview.jpg)

### Water in the leaf

The same water model appears in vacuoles, in the matrix of a
[mitochondrion](https://antoine-levitt.github.io/powers-of-ten/#leaf/mitochondrion) and
[inside thylakoids](https://antoine-levitt.github.io/powers-of-ten/#leaf/water).
It uses a 4.8 nm square of randomly placed, face-on molecules with a minimum
O–O separation of 0.266 nm. The O–H length and H–O–H angle come from the
[NIST gas-phase geometry](https://cccbdb.nist.gov/exp2x.asp?casno=7732185).
The layer illustrates the bent shape of a molecule. The vacuole also contains
glucose, potassium and chloride ions. The mitochondrial matrix contains ATP
and ions. The stroma contains ATP and Rubisco. Concentrations are illustrative.
The model omits intermolecular forces and motion.

### What is measured?

The blade is an AI-generated image. Its assigned scale is illustrative.
We trace its outline, approximate the midrib and use colour to estimate
where the smaller veins are. The microscopic model represents a typical
lower epidermis. A 624 × 528 µm field repeats across the blade.
A separate field of elongated cells follows the midrib and petiole.
A translucent sheen represents the cuticle. The view stays on the underside as you zoom,
so the tubes inside the veins remain hidden.

[Tolleter et al. (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10988163/)
use five chloroplasts per guard cell, roughly 4 µm in diameter (§4.4.4).
They model a guard cell with radii of 7.5 and 3 µm (§5.5) and report a
mean wall thickness of 150 nm for pavement cells.
The drawing shows all five chloroplasts in each guard cell at once. Positions,
orientations, colours, the number of stacks and the projection of each organelle
are illustrative. The two sides of each shared wall have their own 150 nm
layer. I gave the [middle lamella](https://pmc.ncbi.nlm.nih.gov/articles/PMC10095952/)
a width of 34 nm. Pectin paths, sugar spacing and microfibril orientations
are illustrative. Each cellulose microfibril represents one sheet of four
chains. A real fibre contains [more than one sheet](https://pmc.ncbi.nlm.nih.gov/articles/PMC11480985/).

`wall.js` projects the carbon and oxygen positions of the origin chain
in [Nishiyama, Langan and Chanzy (2002), supporting crystal data](https://doi.org/10.1021/ja0257319.s001)
onto the b,c plane, then bends the sheet along the illustrated fibre.
The sample is cellulose Iβ from tunicates. Adjacent units differ by
a half turn and a displacement of 0.519 nm. Hydrogens are omitted.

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

### Inside a nucleus

The [nucleosome](https://antoine-levitt.github.io/powers-of-ten/#leaf/nucleosome)
uses the [Arabidopsis structure 9K42](https://www.rcsb.org/structure/9K42).
It contains eight histones with 746 resolved Cα sites and 145 resolved
positions per DNA strand in the coordinate file. Each backbone follows the
C4′ sites of the sugars. A connection across the strands represents a
base pair. The laboratory DNA sequence is common to all copies.

The paths and linker DNA between cores are illustrative. Short runs of
nucleosomes repeat in an 864 nm square. This represents one plane of
chromatin and makes no prediction about how particular genes fold.
Regenerate the small coordinate file with
`python3 extract_nucleosome.py /path/to/9K42.pdb` using
[9K42.pdb](https://files.rcsb.org/download/9K42.pdb).

### Atomic detail

The finest level of a nucleosome and the LHCII protein uses projections
of the deposited non-hydrogen atoms. Glucose, ATP and the sugar rings in
pectin use idealised coordinates from the PDB Chemical Component Dictionary.
The head groups in most membranes and the heads and tails in thylakoids
are schematic. They illustrate two views of a membrane with different
lipids. Neither represents the composition of a specific membrane.

Several structures use **repeating samples** of atomic positions. Each
sample projects a 2 × 2 × 1.5 nm box from a deposited structure.
The source is [3J8A](https://www.rcsb.org/structure/3J8A) for actin,
[9H3G](https://www.rcsb.org/structure/9H3G) for ribosomal RNA,
[8RUC](https://www.rcsb.org/structure/8RUC) for Rubisco and
[1BMF](https://www.rcsb.org/structure/1BMF) for the ATP synthase head.
The nuclear pore uses the actin sample to illustrate generic protein.
A sample cannot tell you where a particular atom occurs in the whole object.

To regenerate `sites.js`, put the [RCSB downloads](https://www.rcsb.org/docs/programmatic-access/file-download-services)
`1rwt.pdb`, `9k42.pdb`, `1BMF.pdb.gz`, `8RUC.pdb.gz`, `3J8A.cif.gz`,
`9H3G.cif.gz` and the component files `GLC.cif`, `ATP.cif`, `ADA.cif` and `NAG.cif` in
one directory. Run `python3 extract_sites.py /path/to/directory`.
Only the compact projection belongs in the checkout.

### Missing detail

A specimen can declare a gap with
`modelCoverage({example:[3, 'Region name', 'What is missing.']})`.
Return `todo: coverage.at('example', level)` from the geometry test in
`inspect`. Call `coverage.mark(ctx,'example',level,viewport,dpr,path)`
after drawing the region and before drawing resolved structures inside it.
Pass a final width for a stroke. The badge and inspector describe the
current point. The project checklist stays outside the viewer.

## Air in the gaps

Air fills the pore and surrounds the fallen leaf. At atomic scales
a point can fall between molecules.

The frozen projection uses a 20 nm slice at 293.15 K and 1 atm, with
p/(kᵦT) ≈ 0.025 particles/nm³. It repeats after 96 nm in either direction.
Orientations are isotropic. The ideal gas has no excluded volume and
particles can overlap in projection. The blue, red and violet spheres
are symbols. The [dry mixture](https://www.noaa.gov/jetstream/atmosphere)
is rounded to 78% nitrogen, 21% oxygen and 1% argon. The sample replaces
about 1% of the particles with water vapour and two with CO₂ (about 430 ppm).
There is no flow through the pore. The internuclear distances come
from NIST for [N₂](https://cccbdb.nist.gov/exp2x.asp?casno=7727379&charge=0)
and [O₂](https://cccbdb.nist.gov/exp2x.asp?casno=7782447&charge=0).

## Archived prototypes

The original cloth and print renderers remain in the repository for
reference. The viewer and search now cover Earth alone.

### Cloth model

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
  The leaf retains its local origin and its 1× framing. The optional
  `extent` and `overview` extend the camera beyond it. `woodland.js` places
  the ground around it and shares anchors between labels and search.
  The camera centre stays inside the enclosing rectangle.
  During motion the leaf normally draws a padded preview of up to
  420,000 pixels. A small pan or zoom samples this original image while the field
  fits and the scale ratio stays within 0.81–1.23. A settled view gets a
  fresh full-resolution redraw after 75 ms.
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
- `viewer.js` handles gestures, inspection and the ruler. One scene is
  active. A new route cancels unfinished image requests. After the new scene
  is ready the viewer drops the previous model, renderer and inspection
  callbacks. A 48 MiB least-recently-used cache shares decoded source images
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
  origin and period. Water, air, chlorophyll and the polymer cutaway all
  use this filter.
- `camera.js` also provides `interactiveRenderer`. Supply a drawing function
  that accepts a target context, viewport, pixel ratio, optional trace and
  preview flag. Any coarser preview must preserve the camera and model.
  The viewer caps motion previews at 420,000 pixels by default. It draws
  at full resolution after 75 ms of inactivity or at the end of an
  animation. A renderer can choose its preview budget per viewport.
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
- `epidermis.js` uses the blade image for transmitted light while the
  surface relief appears. That illumination fades in the cutaway. At
  cell scale the cached and live views share the same organelle geometry.
  Membrane lanes resolve according to the screen spacing between sacs.
  At very high magnification a stroke covering the whole field can be
  replaced by a local fill. Atoms and labels use the same positions at
  every sampling rate.
- After changing the cell geometry or colours, run `node bake-leaf.cjs`
  to rebuild the preview, `relief.webp` and `tissue.webp` from the paths used at
  high zoom. This needs the browser test dependencies below. Run
  `python3 bundle.py` afterwards to refresh the standalone viewer.

Earth and its local examples share one camera. New landscapes can be
registered in `earth.js`. See [Adding a landscape](ENGINE.md).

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

For a visual comparison of eight journeys, see the
[frame capture instructions](ENGINE.md#comparing-two-builds).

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
