# Big Bang Golf course database

**Attribution and license**  Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). This database of transformed hole lines, polygons, and course metadata is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Retain attribution when using these files. A machine-readable copy is included here. Download [the index](index.json) and the individual JSON files named by its IDs. The game also offers a Course file download on each published entry.

## Launch collection

| Collection | Layouts | Holes | Inputs |
| --- | ---: | ---: | --- |
| Donald Ross collection, including CRCC | 307 | 5,325 | [Ross simulator](https://golf.chucksi.com/) course models |
| Coore & Crenshaw, Alister MacKenzie, Pete Dye | 45 | 800 | [Architect preview catalog](https://architect-golf-preview.tinyprompters.workers.dev/architects.json) published builds |
| Elmcrest | 1 | 18 | [Elmcrest](https://elmcrest.chuckcrawley.com/) hole lines and local map extract |
| Ellis, Gardner, Twin Pines | 3 | 54 | Cedar Rapids Golf Atlas course geometry |
| **Total** | **356** | **6,197** | December 2026 snapshot |

The Ross collection includes Asheboro and Tryon from the simulator builds in addition to its 306 listed entries. The two Asheville models DR250 and DR252 share the same hole lines. Only DR252 is indexed and its identity needs verification. The [Cedar Rapids Country Club tour](https://crcc.chuckcrawley.com/) and the Ross simulator share a single entry for DR097.

Local coordinates were converted to whole yards. We simplified surface boundaries with a tolerance of about 1.1 yards. All 356 bundled layouts use separate [landscape data](../terrain/README.md) for the terrain view, elevation and approximate green break. The course JSON alone retains a simpler rise value where available. The engine fills gaps with a playable green and, where needed, a simplified fairway. The game builds decorative scenery from thinned samples and generated details at runtime.

The launch set has 331 eighteen-hole layouts, 23 nines, one 15-hole layout and the 17-hole Sandbox short course. The index flags automatic routing, historical nines, partial models and previews where known. Names and architect labels follow the source collections. The models are approximations for play. They have no standing as official yardage guides, current scorecards, endorsements or navigation aids.

The original simulator programs, aerial images, terrain files, club marks, and third-party assets stay outside this database. For file format and contribution steps see the [game guide](../README.md).
