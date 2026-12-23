# How the real trail data is made
Python 3 with numpy, scipy, numba, shapely, duckdb, requests, opencv. Paths are written for a work folder `/home/claude/w` and scripts in `/home/claude/src`; change them at the top of each file. A full run reads a lot from the network and takes hours.

Order: `layers.py` (ATC/NPS layers) → `lsproj.py`, `chain.py`, `path0.py` (one continuous line, mile by mile) → `lidar.py` (1 m ground along it) → `refine.py` (nudge onto the visible tread) → `trees.py` (crowns from aerial photos, heights from the canopy map) → `species.py` → `wide.py` (middle and far ground, land cover) → `hydro.py`, `cross.py` (streams) → `roads.py`, `roadx.py` → `features.py` (bridges, tread, shelters) → `pack.py path`, `pack.py land 0 1`, `pack.py far`. `cog.py` reads pieces of cloud rasters.

By hand after `features.py`: 16 "Road bridge" decks where the paved trail shares a road bridge, deck lengths fitted to where the path is carried, and gaps under bridges closed in the water map. These live in `data/features.json` and in the packed files: re-running `features.py` loses them.

`check/`: `walk.py from to step` (path, ground and drawn ground), `probe.py mile...`, `shot.py out.jpg W H quality 'mile|js'...`, `play.py`, `wild.py`, `socks.py`.
