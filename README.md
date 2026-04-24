# Space Atlas

This project is a Vite app with React and Three.js tooling for a source-labeled interactive space atlas.

## Current prototype

- Gaia DR3-backed local star neighborhood loaded from a generated JSON sample
- OpenNGC-backed extragalactic layer for cataloged galaxies with redshift-derived Hubble-flow distances where appropriate
- Proper-motion-aware Gaia playback around the Gaia DR3 reference epoch
- Date/time controls with exact datetime entry, playback speed, and epoch scrubber
- Top-of-screen indexed search bar with deep-linkable object state in the URL
- Floating information dock with reference facts, live ephemeris values, compare mode, bookmarks, sources, and a solar-system mini-map
- Inspectable object renderer for planets, moons, stars, nebulae, clusters, black holes, and exoplanets
- Earth close-up using NASA Blue Marble imagery plus type-specific scientific fallback rendering

## Planned meaning of "live"

The current galaxy still combines simulation with catalog data. "Live" can evolve in layers:

- live viewport interaction and time controls
- live solar-system ephemeris values for supported bodies
- real catalog-backed stars where we have source data
- live Earth sky and astronomy alerts where public feeds exist

## Data sources

- Gaia DR3 sample queried from the official ESA Gaia Archive TAP service
- NASA 3D resource textures and imagery for Earth, Venus, Moon, Mars, Jupiter, Saturn, and Neptune
- NASA MESSENGER Mercury global mosaic
- NASA New Horizons Pluto global color map
- Solar-system positions calculated with `astronomy-engine`
- OpenNGC galaxy data built from NED, HyperLEDA, SIMBAD, and HEASARC-derived source columns

## Local development

1. Install dependencies: `npm install`
2. Start the dev server: `npm run dev`
3. Build for production: `npm run build`

## Stack

- `React`
- `Vite`
- `three`
- `@react-three/fiber`
- `@react-three/drei`
- `astronomy-engine`

## Architecture

- `src/data/catalog.js`: indexed object catalog and render metadata
- `src/data/dataManifest.js`: source manifest groups shown in the provenance panel
- `src/lib/search.js`: search ranking and filtering
- `src/lib/astronomy.js`: live solar-system snapshot generation
- `src/lib/extragalacticCatalog.js`: transient OpenNGC galaxy object builder
- `src/lib/horizons.js`: NASA/JPL Horizons validation parsing
- `src/lib/gaia.js`: Gaia proper-motion propagation and level-of-detail frame building
- `src/lib/measurements.js`: comparison and measurement helpers
- `src/lib/urlState.js`: deep-link and shared-view URL state
- `src/components/TopSearchBar.jsx`: top-level search UX
- `src/components/TimelineBar.jsx`: time scrubber and playback controls
- `src/components/InfoDock.jsx`: facts, live metrics, comparison, bookmarks, and sources
- `src/components/ObjectScene.jsx`: inspection renderer for planets, moons, and stars

## Next milestones

- stream larger Gaia subsets instead of shipping a single local sample
- improve bundle splitting for the heavier rendering and ephemeris code
- add optional backend services for astronomy refresh jobs
