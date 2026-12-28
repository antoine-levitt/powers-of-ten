# Earth imagery

All filenames below are relative to `assets/earth/`. The client loads the files
from this repository. It makes no requests to external map services.

## Satellite views

- `world.webp` comes from [Blue Marble Next Generation, September 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/).
  Credit NASA Earth Observatory, Reto Stöckli, NASA Goddard Space Flight Center.
  [Original JPEG](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography/september/world.topo.200409.3x5400x2700.jpg)
  resized to 3584 × 1792, WebP quality 83. The higher-resolution version
  `world-hd.webp` keeps the original 5400 × 2700 pixels at WebP quality 78.
  Only one map is fetched, depending on WebGL support, device memory
  and data-saving preferences.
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

`cover.js` is a compact classification grid derived from the 2024
[MODIS land cover survey](https://doi.org/10.5067/MODIS/MCD12Q1.061),
Friedl and Sulla-Menashe, NASA LP DAAC. We use the IGBP classes from
[NASA GIBS](https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/1.0.0/WMTSCapabilities.xml).
The service samples the source for display. This is a coarse illustration,
unsuitable for locating a particular building, beach or crop.

Rebuild from the repository root with NumPy and Pillow. Use the same
map year for both halves. The input files stay outside Git.

```sh
dir=$(mktemp -d)
base='https://gibs.earthdata.nasa.gov'
curl -fLsS "$base/colormaps/v1.3/MODIS_IGBP_Land_Cover_Type.xml" -o "$dir/atlas-modis.xml"
map="$base/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual&SRS=EPSG:4326&TIME=2024-01-01&FORMAT=image/png&STYLES=&WIDTH=3600&HEIGHT=3600&BBOX="
curl -fLsS "${map}-180,-90,0,90" -o "$dir/atlas-modis-west.png"
curl -fLsS "${map}0,-90,180,90" -o "$dir/atlas-modis-east.png"
python3 tools/cover.py "$dir"
python3 bundle.py
```

The dominant nonurban cover in each 0.1° cell is stored alongside
four urban flags at 0.05°. We bridge narrow patches of water surrounded
by development. The browser perturbs the boundaries and adds smaller
wooded patches among fields. Open vegetation groups
grassland, wetland, savanna and scrub. The same sampler drives the worker,
main canvas and point inspection.

The forest vote groups evergreen broadleaf (IGBP 2) with deciduous
broadleaf, mixed forest and woody savanna (4, 5 and 8). Within that
group, a majority of evergreen broadleaf votes selects an evergreen
stand. Needleleaf forest (1 and 3) has its own vote. Only the dominant
cover comes from the survey. The plants below the canopy are examples.

MODIS groups barren surfaces together. To choose between two illustrations,
we use sand where at least one third of the surrounding 15 × 15 cells are
barren, the surrounding 7 × 7 cells contain no permanent snow or ice and
the latitude is within 55° of the equator. Other barren cells show
[exposed rock](https://antoine-levitt.github.io/powers-of-ten/#leaf/locate-outcrop).
This heuristic keeps isolated Alpine outcrops distinct from extensive desert
terrain. It cannot determine rainfall, elevation or the composition of a rock.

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
