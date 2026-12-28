# Earth imagery

All filenames below are relative to `earth/`. The client loads the files
from this repository. It makes no requests to external map services.

## Satellite and aerial views

- `world.webp` comes from [Blue Marble Next Generation, September 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/).
  Credit NASA Earth Observatory, Reto Stöckli, NASA Goddard Space Flight Center.
  [Original JPEG](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography/september/world.topo.200409.3x5400x2700.jpg)
  resized to 3584 × 1792, WebP quality 83.
- `clouds.webp` comes from NASA Earth Observatory’s [Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/).
  [Cloud composite](https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/cloud_combined_2048.jpg),
  WebP quality 71. It represents no particular day.
- `france.webp` uses [NASA GIBS Blue Marble shaded relief](https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=BlueMarble_ShadedRelief&SRS=EPSG:4326&BBOX=-9,40,15,57&WIDTH=3072&HEIGHT=2176&FORMAT=image/jpeg)
  resized to 2352 pixels wide, WebP quality 80.

The next three images use [IGN BD ORTHO](https://www.data.gouv.fr/datasets/bd-ortho-r)
under the [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/).
Source IGN, Géoplateforme, retrieved 27 December 2026. The capture dates
vary across the mosaic. The renderer approximates local distances with
the length of one degree at 48.43° N and blends neighbouring resolutions.

| Image | Source bounds (west, south, east, north) in degrees | Output width | WebP quality |
|---|---|---:|---:|
| `basin.webp` | [1.13, 47.43, 4.07, 49.43](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=CRS:84&BBOX=1.13,47.43,4.07,49.43&WIDTH=2048&HEIGHT=2048&FORMAT=image/jpeg) | 1680 | 62 |
| `region.webp` | [2.19, 48.15, 3.01, 48.71](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=CRS:84&BBOX=2.19,48.15,3.01,48.71&WIDTH=1400&HEIGHT=1400&FORMAT=image/jpeg) | 1400 | 68 |
| `bois.webp` | [2.49, 48.36, 2.71, 48.50](https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=CRS:84&BBOX=2.49,48.36,2.71,48.50&WIDTH=1680&HEIGHT=1680&FORMAT=image/jpeg) | 1680 | 68 |

## Illustrative woodland

The following five images were generated with the built-in ImageGen tool
and converted to WebP. The renderer places them at 48.43° N, 2.60° E,
with widths of 1900, 370, 84, 18 and 5 metres respectively. Individual
trees and landmarks are fictional. The prompts describe the desired
composition. The renderer sets the actual footprint of each image.

### `forest.webp`

> Full bleed square photorealistic satellite orthoimage, perfectly vertical overhead. A vast continuous French forest in early autumn, roughly 2.8 km across, part of Fontainebleau woodland, completely filling the frame. Texture scale like true satellite photography, 350 very tiny tree crowns across the image, appearing as very fine points. Dark forest green, muted emerald with olive and warm ochre flecks. Large irregular subtle patches of different tones characteristic of mixed forest species and gently undulating terrain. The center is solid natural forest with NO large clearing at center. Scattered subtle irregular pale sandstone outcrops and muted golden glades toward one edge. Fine realistic natural aerial forest texture, branching contours, slight depth from sunlight from top left. No mountains, no horizon, no atmosphere, no man-made paths, no fields, no roads or buildings, no rivers. No symbols, frame, text or labels. Single overhead photo, no collage.

### `crowns.webp`

> Full-bleed square tack-sharp aerial landscape photograph with a perfectly vertical nadir perspective. A dense continuous French mixed forest canopy fills the entire square, like a detailed satellite view photographed from directly above in early autumn. The frame covers 340 metres of forest, about 55 different tree crowns across and 55 down the image. Thousands of trees, individually distinguishable rounded crowns irregularly interlocked, natural clusters of different species. Predominantly rich fresh olive and muted forest greens with darker patches of pine, pale yellow-green and gold birches, small splashes of rust. A few tree shadows on the right of each large tree, bright warm sunlight from upper left. Canopy at the center uninterrupted green. Photorealistic real aerial texture suitable for a nature atlas. No roads no paths no patches of bare ground no houses no water no mountain ridges no sky or horizon no tilt no inset no labels no text.

### `canopy.webp`

> Square, full bleed orthographic aerial photograph for a scientific zoom atlas. One perfectly vertical nadir view down into a real-looking temperate mixed oak, birch and pine woodland in northern France in early autumn, from a drone directly overhead. Framing spans about 110 metres, about fourteen full grown tree crowns across, hundreds of separate trees. Irregular interlocking emerald, dark green, olive, sage and yellow ochre deciduous crowns, several rusty orange trees, varied sizes, richly detailed natural foliage. Slanting sun from upper left, soft shadows to lower right. At the exact center of this square, a single small irregular natural break in the canopy reveals a sunlit brown earthy floor of russet dry leaf litter sparsely dotted with green undergrowth. The gap is only about one tenth the width of the image, irregular and surrounded by overhanging branches. Natural dense forest all around all the way to four edges. Beautiful realistic field photography, fine details, no vignette or border. No horizon, sky, tilted view, stream, roads, text, paths, people, buildings, markings, frames or collage.

### `gap.webp`

> Nadir drone photograph, square. Looking straight down from directly ABOVE a real northern French mixed forest clearing on a sunny early autumn day. This is a VERY CLOSE view of the canopy, an area just 17 metres across. Broad irregular branches covered in masses of small separate sunlit leaves of lime green, olive, dark pine and a little gold in the corners form an uneven natural frame around all edges of the photograph. These oak and birch branches reach in from either side. Through a gap in the middle measuring about EIGHT metres (half the width of the frame), we can clearly see a flat sunlit clearing on the ground far below. The clearing is a carpet of dark cinnamon brown pine needles and tiny dry leaves with some scattered stones, a weathered log on the left, tufts of fern and green moss around its margins. The exact centre is clear dark earth. Dappled natural shadows, light comes from upper left, green and gold leaves catch the light; sharp photographic focus over entire photo. The visual impression is of looking vertically down between the overhanging branches at the forest floor directly beneath. No artificial paths or traces of humans, no roads or structures, no labels, no sky or horizon, no perspective tilt. Single full bleed image.

### `clearing.webp`

> Ultra realistic nature photograph for a scientific zoom atlas. Square frame, directly overhead looking vertically down onto a small sun-dappled woodland clearing in Fontainebleau, France in early autumn. It is a 6 metre wide area on the ground, shot from above, perfectly perpendicular to the horizontal ground, completely filling the frame, no horizon. Rich physical detail and dramatic but natural soft shadows from branches. The middle half of the frame is a carpet of dark brown forest humus, reddish pine needles, tiny dry scattered oak and yellow birch leaves, twigs, some growing cushions of green moss. The exact centre is an unobstructed sunlit patch of dark brown earth mixed with pine needles. Around the periphery, delicate fern fronds, some mossy pale sandstone boulders, one rotting fallen log entering the upper left corner, bramble leaves and low bushes along the margins. Warm sunlight from upper left, richly layered details. Muted earthy colours and lush greens. National Geographic quality. No flowers, no manufactured objects, no people, no path, no road, no text, no graphics, no border.

## Preview sheet

Rebuild the low-resolution fallback from this directory using ImageMagick.

```sh
montage world.webp clouds.webp france.webp basin.webp region.webp bois.webp \
  forest.webp crowns.webp canopy.webp gap.webp clearing.webp \
  -tile 3x4 -geometry '336x252!+0+0' -quality 66 overview.webp
```

## Global samples

`cover.js` stores a four-class map with 15 cells per degree. Each
horizontal run stores its length and a category. The browser decodes
the runs into a two-bit grid and interpolates between neighbouring cells.

The map uses [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)
public-domain data at 1:10 million scale. Download and unpack
[land](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip),
[lakes](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_lakes.zip)
and [urban areas](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_urban_areas.zip)
to one directory. With NumPy, Pillow and pyshp installed, run
`python3 earth/cover.py /path/to/directory` from the repository root.
The original shapefiles stay outside Git.

Open water includes lakes. Urban areas override land and water at this
resolution. A rough colour test on the Blue Marble land pixels selects
desert. To regenerate `tones.js`, run `python3 earth/tones.py` with
Pillow and NumPy. It reduces the local September Blue Marble image to
1080 × 540 brightness samples and reserves a code for bright, nearly
white ground. A run-length code skips dark blue water. The browser
uses these values and latitude to suggest forests, farmland and snow.
This is a drawing rule. It cannot identify land use or seasonal snow.
Small islands, cities and coasts can easily land in the wrong category.

The [sandy shore](../README.md#sandy-shore) takes its origin from
the intersection of the Natural Earth land polygon with latitude
25° S on the Atlantic coast of Namibia, near 14.8294° E. A local
window extends 13.5 km north and south and 7.2 km to either side
of an approximate coastal trend in the atlas plane. These bounds
serve to select the example. There is no survey of this beach behind
the shading, foam or individual grains. Background on
[breaking waves](https://www.noaa.gov/jetstream/ocean/waves/jetstream-max-anatomy-of-wave)
and [sea foam](https://oceanservice.noaa.gov/facts/seafoam.html) comes
from NOAA.

The [procedural desert](../README.md#procedural-desert) is the default.
The older desert sheet is only requested with `?desert=photos`.

The three texture sheets below were made with the built-in ImageGen tool
and converted to WebP at quality 76. The four quadrants of each sheet
repeat with a blended strip at each edge. The widths in the prompts are approximate.
The actual widths and transitions are set in `globe.js`. Surface bubbles
and suspended particles are drawn procedurally. In the atomic view the sea
uses the atlas water model and both solid paths use the quartz structure.

### `sea.webp`

> Produce a square texture atlas asset for a scientific continuous zoom viewer: a precise 2 by 2 grid of four equally sized SQUARE photorealistic textures, no gutters, no border at all, no lettering or graphics anywhere. Exact clean split along the horizontal and vertical midlines, all four photos go to their edges. Each is a full bleed detailed photograph looking perfectly straight down, flat orthographic nadir projection, morning sunlight from upper left. The four quadrants show successive levels of zoom at the same place. Sharp documentary, realistic colours, high detail throughout each panel. Open sea, no land or sky, no boats or animals. Top left, satellite photo of dark ultramarine sea with subtle wisps of teal current swirling across water spanning 40 km. Top right, from a plane above 900m of ocean, richly blue water with countless tiny scattered whitecaps in wind streaks, no clouds. Bottom left, drone looking straight down at 30m of sunlit sparkling ocean waves, deep blue turquoise, beautifully detailed curling streaks of white foamy surf crossing diagonally near one edge, deep clear water in the middle. Bottom right, a close up directly from above the teal blue water surface about 1 metre across, delicate glassy ripples, realistic refracted sunlight glints on crests, very little foam.

### `desert.webp`

> Produce a square texture atlas asset for a scientific continuous zoom viewer: a precise 2 by 2 grid of four equally sized SQUARE photorealistic textures, no gutters, no border at all, no lettering or graphics anywhere. Exact clean split along the horizontal and vertical midlines, all four photos go to their edges. Each is a full bleed detailed photograph looking perfectly straight down, flat orthographic nadir projection, morning sunlight from upper left. The four quadrants show successive levels of zoom at the same place. Sharp documentary, realistic colours, high detail throughout each panel. Sahara, only sunlit golden sand. Top left, a satellite view of sand sea 40 km across, great curving patterns of thousands of honey gold dunes and peach sandy plains. Top right, from a plane, a 1 km field of sharply crested ochre barchan dunes with deep rust shadows beautifully sculpted by wind. Bottom left, drone view of 8 metres of warm tan sand with many delicate parallel sinuous wind ripples. Bottom right, a photorealistic extreme macro of dry sand 6 millimeters across, hundreds of individually distinct translucent golden, pale or amber quartz grains, irregular and slightly rounded with many sparkling facets and tiny shadows, focus stacked. No plants, no tracks, no horizon, no rocks.

### `city.webp`

> Produce a square texture atlas asset for a scientific continuous zoom viewer: a precise 2 by 2 grid of four equally sized SQUARE photorealistic textures, no gutters, no border at all, no lettering or graphics anywhere. Exact clean split along the horizontal and vertical midlines, all four photos go to their edges. Each is a full bleed detailed photograph looking perfectly straight down, flat orthographic nadir projection, morning sunlight from upper left. The four quadrants show successive levels of zoom at the same place. Sharp documentary, realistic colours, high detail throughout each panel. Top left, true colour satellite image of a sprawling dense European metropolis 24 km across. Grey beige urban fabric and leafy parks, dense buildings with tiny pale streets weaving through them, no large waterway. Top right, vertical aerial orthophoto of 700m of dense city blocks, flat roofs in pale concrete and terracotta, tree lined boulevards and small courtyards, a large light grey concrete roof AT THE CENTRE. Bottom left, perpendicular top down drone view of one flat light grey concrete rooftop 22 metres across, small ventilation pipes and skylights along edges, rectangular expansion joints, soft grime, parapet, middle area is bare sunlit concrete. Bottom right, extreme close up of 9 centimetres of weathered light gray rough concrete, visible little round air pits and many encased small speckled angular stones, fine sand and mineral aggregate, detailed realistic texture. No people, no labels.
