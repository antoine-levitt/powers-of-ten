# Cloth and print prototypes

These early experiments are kept for reference. The [live atlas](../README.md)
uses [cotton](../src/human/cotton.js) for the clothes and blanket.

## Cloth model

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

## Implementation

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
