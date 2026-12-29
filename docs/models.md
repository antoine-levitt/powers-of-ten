# Model notes

[Open the atlas](https://antoine-levitt.github.io/powers-of-ten/) · [Project README](../README.md)

[Scientific sources](references.md) · [Scientific review](scientific-review.md)

## One viewpoint

Keep the viewpoint fixed as you pan and zoom. Different instances can face
different directions. The drawing can fade a surface to show the inside of a
cell. Some structures will remain hidden from this viewpoint.

## Solar System

The [inner planets](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-inner)
and outer planets share a scale. Coloured markers identify bodies too
small to see. The orbits are circles with radii from the
[JPL orbital elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html).
Planet sizes use [JPL mean radii](https://ssd.jpl.nasa.gov/planets/phys_par.html).
The angles are chosen to keep the planets distinct. The atlas includes Earth’s Moon and the
[four Galilean moons](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-jovian),
using [orbital radii](https://ssd.jpl.nasa.gov/sats/elem/) from JPL.
The other worlds have procedural illustrations of their
large-scale features. The [ring boundaries](https://planetarynames.wr.usgs.gov/Page/Rings?rings=saturn)
use measured distances from Saturn. The finer bands and the ice fragments
are invented.

## Earth

The [globe](https://antoine-levitt.github.io/powers-of-ten/#leaf/earth)
uses [NASA satellite imagery](../assets/earth/SOURCES.md). The same land-cover
rules apply around the starting point and elsewhere on Earth.
Zoom into the [canopy](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-canopy)
to follow a young tree down to a single leaf.

The [farmland view](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-farm)
shows a town, woods and fields together. Try following a field down to
the rows of plants or moving into the town to see individual roofs.
A [snowfield](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-snow)
shows the transition from wind ridges to individual grains.

The [land-cover grid](../assets/earth/SOURCES.md#global-samples) comes from
the 2024 MODIS survey. It also supplies the offshore water mask for the
[streamed NASA imagery](../assets/earth/SOURCES.md#satellite-views).
`landscape.js` varies the boundaries locally and adds
small patches of woodland to fields. Streets, buildings and individual
plants are invented. The geographic survey is too coarse to locate
them. The [roads](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-road)
join nearby settlements and meet through streets at the edge of town.
The survey identifies [needleleaf](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-needleleaf)
and [evergreen broadleaf](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-evergreen)
forests. For bare ground we use nearby ice, latitude and the size of the
barren area to choose between sand and [exposed rock](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-outcrop).

Local scenes reuse representative materials. A [grass blade](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-grass)
in a meadow or on a lawn leads to a strip of green leaf cells.
The [crop rows](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-cropRows)
and [saplings](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-saplings)
both lead into the leaf model.
At close range you can pan from one plant to another. The spacing
between crop rows is 40 cm in the model. Snow and a fragment in Saturn’s
rings share an example of [growth steps](https://pmc.ncbi.nlm.nih.gov/articles/PMC2993344/)
and one projected layer of [hexagonal ice](https://www.its.caltech.edu/~atomic/snowcrystals/ice/ice.htm).
The steps illustrate laboratory observations. The model arranges the
oxygen centres in six-sided rings with one hydrogen along each edge.
The view hides hydrogens directly behind oxygen atoms. The repeating
arrangement is one example of many possible orientations.

The Namib shore has its own example. Close-up textures can repeat,
with a narrow overlap at the edges.

At ground level `earth.js` stores a geographic anchor and starts measuring
distances in the local sample. The camera can keep a subnanometre offset
without adding it to the radius of the planet. `globe.js` draws an orthographic projection with
WebGL 2 or a Canvas fallback. Higher resolution satellite images load on demand.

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

The ground around the leaf uses the same procedural drawings as the
leaf litter under the trees. The reference patch measures 24.6 × 16.4 cm.
At high magnification, the area immediately around the leaf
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

A curved midrib and a width profile define the blade. Drawing and picking
use the same outline and branching veins. The length is illustrative.
The microscopic model represents a typical
lower epidermis. A 624 × 528 µm field repeats across the blade.
A separate field of elongated cells follows the midrib and petiole.
A translucent sheen represents the cuticle.

Zooming in on the [midrib](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-midrib)
keeps the surface in view. The veins underneath and the mesophyll are
hidden. To find chlorophyll, follow a guard cell beside a
[stoma](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-stoma)
into one of its chloroplasts.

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
`python3 tools/extract_lhcii.py /path/to/1RWT.pdb`. No download is needed at runtime.

### Inside a nucleus

The [nucleolus](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-nucleolus)
contains clusters of ribosome precursors and strands of ribosomal RNA.
A 1.152 µm repeat shares positions between drawing, picking and search.
The spacing and shapes are illustrative.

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
`python3 tools/extract_nucleosome.py /path/to/9K42.pdb` using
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
one directory. Run `python3 tools/extract_sites.py /path/to/directory`.
Only the compact projection belongs in the checkout.

The skin, nail and hair examples share a projection of the two human
keratin chains in [4ZRY](https://www.rcsb.org/structure/4ZRY). Run
`python3 tools/extract_keratin.py /path/to/4ZRY.pdb.gz` to rebuild it.
The repeated arrangement of these fragments is illustrative.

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
