# Course landscapes

The game downloads one landscape alongside the selected layout. The December 2026 set contains 356 files. Their median size is about 68 KB before transfer compression. The game can render a local course with only a routing line and a rise value.

## Sources and attribution

These are reduced terrain and vegetation samples derived from the existing Ross and architect simulator builds, Elmcrest terrain model and the Cedar Rapids Golf Atlas. The source field preserves the project's dataset identifier. There are 322 EPT identifiers, 23 NOAA identifiers, four USGS point cloud files, four local USGS 3DEP grids, two 1 m DEMs labelled dem_1m and one New Brunswick grid. These files are separate from the MIT game code. Retain source identifiers, provider notices and the [course map attribution](../courses/README.md).

Riverside Country Club (DR002) uses NB-ERD_2018_aoi1-1m. Contains information licenced under the [GeoNB Open Data Licence](https://geonb.snb.ca/documents/license/geonb-odl_en.pdf). The data is resampled and simplified for play. No provider endorsement is implied.

The landscape is an arcade approximation. The grid has a 14–41 yard pitch and heights rounded to a quarter yard. Coarse slope powers the putting aid. The rendering flattens the tee and smooths ground near the cup. The game uses thinned tree samples on 350 courses and procedural woodland at Elmcrest, Ellis, Gardner, Twin Pines, DR265 and DR403. Tree species, colors, distant hills and skies are decorative. Trees do not intercept shots. Check source coverage and reuse terms before distributing additional landscapes.

## Decoding

Each JSON document uses the same yard coordinates as the corresponding course. The lower-left origin is x, y. The grid has w columns and h rows, increasing east and north by step yards. z contains base64-encoded, little-endian signed 16-bit values. Each row begins with an absolute height in quarter yards followed by horizontal differences. Sum each row before scaling. The decoder interpolates between four adjacent samples and clamps to the edge.

The trees string encodes rows of four unsigned little-endian 16-bit integers. The first two measure x and y in two-yard units from the grid origin. The third is approximate height in yards. The final word contains a radius in yards in the low six bits and a conifer flag in bit six. The renderer removes samples on playing surfaces and near the ball. See [landscape.js](../landscape.js) for the decoder.
