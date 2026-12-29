# Powers of Ten

Start with [HANDOFF.md](HANDOFF.md) for the current state, design decisions
and checks. Read the relevant sections of [ENGINE.md](ENGINE.md) when
changing coordinates, rendering or inspection. The live code is in
`src/`. The prototypes in `archive/` are separate.

The long-term goal is to reach atoms from every subject. Placeholders
are fine while building out each branch.

When showing Antoine a change to the atlas, publish it to GitHub Pages,
verify the live site and link directly to the relevant view.

## Design suggestions

A useful test for a new route is “If I zoom in on something that catches
my eye, am I still looking at that thing?” These are working preferences
for the atlas. If a case seems to need an exception, it’s worth discussing.

- Prefer a continuous zoom in the same plane. If the next view needs a
  section, a rotation into depth or a different specimen, a good stopping
  point is the last surface we can show honestly. Circular inserts and
  detached samples broke that continuity in both the leaf and the person.
  We’ve set depth aside until we have an approach for the whole atlas.
- For v1, favour fuller human and leaf biology within the current scope.
  More terrestrial and space coverage can wait for v2.
- A little variation in spacing, orientation and shape helps living tissue
  look organic where the biology allows it. A seed tied to the object or
  its coordinates keeps it still while you pan, zoom or revisit a link.
- The canvas works well with labels, the scale and the bottom-right scene
  name and trail. Explanations fit in the inspector and destinations in
  the atlas tree. The README is a short introduction with the teaching
  aim, limits of scientific review and invitation to contribute. Detailed
  notes and sources fit better in linked pages.

## Implementation and review suggestions

- Prefer one definition of a region’s shape, frame, material and children.
  Drawing, picking and visibility can then agree even at an edge. A thin
  branch can enter a viewport between the corners and miss the centre.
- Let each object handle its own finer structure in local coordinates.
  Shared biology such as chromatin is a good candidate for reuse across
  plants and animals. The navigation model is a natural home for zoom
  limits and focus decisions.
- Try changes on one representative route first. A useful comparison
  includes both the rendered image and the material returned by a click.
  A reproducible failure makes a good regression test.
- Explore from the image as well as from bookmarks. Pick an interesting
  detail off centre, zoom in, follow a smaller feature, pan across an edge,
  then zoom back out. Does the same feature stay put? Does the label still
  match? Reopening a shared link and trying a phone viewport can expose
  other problems. A successful trip down the centre of a route says little
  about coverage elsewhere.
