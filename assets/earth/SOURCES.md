# Earth imagery

All filenames below are relative to `assets/earth/`. The client loads the files
from this repository. It makes no requests to external map services.

## Satellite views

- `world.webp` comes from [Blue Marble Next Generation, September 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/).
  Credit NASA Earth Observatory, Reto Stöckli, NASA Goddard Space Flight Center.
  [Original JPEG](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography/september/world.topo.200409.3x5400x2700.jpg)
  resized to 3584 × 1792, WebP quality 83.
- `clouds.webp` comes from NASA Earth Observatory’s [Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/).
  [Cloud composite](https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/cloud_combined_2048.jpg),
  WebP quality 71. It represents no particular day.
- `france.webp` uses [NASA GIBS Blue Marble shaded relief](https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=BlueMarble_ShadedRelief&SRS=EPSG:4326&BBOX=-9,40,15,57&WIDTH=3072&HEIGHT=2176&FORMAT=image/jpeg)
  resized to 2352 pixels wide, WebP quality 80.

## Preview sheet

Rebuild the low-resolution fallback from this directory using ImageMagick.

```sh
montage world.webp clouds.webp france.webp -tile 3x1 -geometry '336x252!+0+0' -quality 66 overview.webp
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
`python3 tools/cover.py /path/to/directory` from the repository root.
The original shapefiles stay outside Git.

Open water includes lakes. Urban areas override land and water at this
resolution. A rough colour test on the Blue Marble land pixels selects
desert. To regenerate `tones.js`, run `python3 tools/tones.py` with
Pillow and NumPy. It reduces the local September Blue Marble image to
1080 × 540 brightness samples and reserves a code for bright, nearly
white ground. A run-length code skips dark blue water. The browser
uses these values and latitude to suggest forests, farmland and snow.
This is a drawing rule. It cannot identify land use or seasonal snow.
Small islands, cities and coasts can easily land in the wrong category.

The [sandy shore](../../README.md#sandy-shore) takes its origin from
the intersection of the Natural Earth land polygon with latitude
25° S on the Atlantic coast of Namibia, near 14.8294° E. A local
window extends 13.5 km north and south and 7.2 km to either side
of an approximate coastal trend in the atlas plane. These bounds
serve to select the example. There is no survey of this beach behind
the shading, foam or individual grains. Background on
[breaking waves](https://www.noaa.gov/jetstream/ocean/waves/jetstream-max-anatomy-of-wave)
and [sea foam](https://oceanservice.noaa.gov/facts/seafoam.html) comes
from NOAA.

The [desert](../../README.md#procedural-desert) and town use procedural
geometry. Their earlier texture sheets and prompts are preserved in
revision `e6a2b2d`.

The ocean surface combines waves at several scales and highlights on
their crests. The pattern gives way to air bubbles and water at close range.
