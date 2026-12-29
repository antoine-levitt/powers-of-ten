# Earth imagery

All filenames below are relative to `assets/earth/`. The client loads the files
from this repository. It makes no requests to external map services.

## Satellite views

- `world.webp` comes from [Blue Marble Next Generation, September 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/).
  Credit NASA Earth Observatory, Reto Stöckli, NASA Goddard Space Flight Center.
  The [21,600 × 10,800 JPEG](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography/september/world.topo.200409.3x21600x10800.jpg)
  supplies the 4,096 × 2,048 overview and a set of 8 × 4 regional tiles.
  The eight native-resolution panels (A1 through D2) supply the
  86,400 × 43,200 grid. Each 1,800 × 1,800 tile spans 7.5° of longitude
  and latitude, or about 463 m per pixel at the equator. The MODIS water
  mask below keeps shallow banks blue. Along the coast, satellite colour
  helps retain shorelines finer than the survey grid. Small islands can
  be missing.
- `clouds.webp` comes from NASA Earth Observatory’s [Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/).
  [Cloud composite](https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/cloud_combined_2048.jpg),
  WebP quality 71. It represents no particular day.

The web viewer requests up to four tiles per level around the viewport.
It skips native tiles containing only open water. The standalone HTML
embeds the regional tiles and omits the native level. A browser requesting
reduced data uses the overview alone.

## Rebuilding the maps

Use the same directory as the survey inputs below. Run these commands
from the repository root with Pillow, NumPy and ImageMagick installed.
The source JPEGs stay outside the repository.

```sh
base=https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography/september/world.topo.200409.3x
curl -fLsS "${base}21600x10800.jpg" -o "$dir/world.jpg"
python3 tools/earth_tiles.py "$dir/world.jpg" "$dir"
for panel in A1 A2 B1 B2 C1 C2 D1 D2; do
  curl -fLsS "${base}21600x21600.$panel.jpg" -o "$dir/$panel.jpg"
  python3 tools/earth_tiles.py "$dir" "$dir" "$panel"
done
python3 tools/earth_tiles.py "$dir" "$dir" manifest
montage assets/earth/world.webp assets/earth/clouds.webp -tile 2x1 -geometry '336x252!+0+0' -quality 66 assets/earth/overview.webp
python3 bundle.py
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

The [sandy shore](../../docs/models.md#sandy-shore) takes its origin from
the intersection of the Natural Earth land polygon with latitude
25° S on the Atlantic coast of Namibia, near 14.8294° E. A local
window extends 13.5 km north and south and 7.2 km to either side
of an approximate coastal trend in the atlas plane. These bounds
serve to select the example. There is no survey of this beach behind
the shading, foam or individual grains. Background on
[breaking waves](https://www.noaa.gov/jetstream/ocean/waves/jetstream-max-anatomy-of-wave)
and [sea foam](https://oceanservice.noaa.gov/facts/seafoam.html) comes
from NOAA.

The [desert](../../docs/models.md#procedural-desert) and town use procedural
geometry. Their earlier texture sheets and prompts are preserved in
revision `e6a2b2d`.

The ocean surface combines waves at several scales and highlights on
their crests. The pattern gives way to air bubbles and water at close range.
