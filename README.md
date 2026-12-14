# geo-lens

A client-side GeoJSON inspector, spatial metrics calculator, SVG vector viewer, and coordinate workbench built with Next.js, TypeScript, and Tailwind CSS.

Everything runs locally in the browser with no external map SDKs, API keys, or network requests.

## Features

- **GeoJSON Editor & Validator**: Live structural and WGS84 bounds validation, JSON syntax line reporting, formatting, and built-in sample datasets (parcel polygon, survey transect, river corridor, and a malformed test case).
- **Spatial Metrics Engine**: Computes bounding box, centroid, Haversine length/perimeter, and spherical-excess geodesic area with unit toggles (`km / km²`, `m / hectares`, `miles / acres`).
- **SVG Vector Viewport**: Aspect-corrected equirectangular projection for `Point`, `LineString`, `Polygon` (including inner rings), `Multi*`, and `GeometryCollection` with zoom, drag-to-pan, graticule grid, and live `Lon / Lat` crosshair readout.
- **Coordinate & WKT Converter**: Bi-directional `Decimal Degrees` ↔ `DMS` ↔ `UTM (WGS84)` conversion and `WKT` (`POINT`, `LINESTRING`, `POLYGON`) ↔ `GeoJSON` parsing/serialization.
- **Local Workspaces & Exports**: Save/reload named snapshots in `localStorage` and export formatted `.geojson`, minified `.geojson`, or flattened vertex `.csv` files.

## Getting Started

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

```bash
bun run lint
bun run build
```

## Project Structure

```text
src/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── geo/
│   │   ├── coord-converter.tsx
│   │   ├── geojson-editor.tsx
│   │   ├── spatial-metrics.tsx
│   │   └── vector-viewport.tsx
│   └── ui/
├── lib/
│   ├── geo-math.ts
│   ├── geo-parsers.ts
│   ├── geo-validation.ts
│   ├── sample-datasets.ts
│   └── utils.ts
└── types/
    └── geo.ts
```
