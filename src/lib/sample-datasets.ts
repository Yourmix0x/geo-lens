import { SampleDataset } from "@/types/geo";

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: "ag-parcel",
    name: "Agricultural Parcel",
    description:
      "Irrigated Willamette Valley wheat parcel with a drainage exclusion ring.",
    category: "polygon",
    raw: JSON.stringify(
      {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            id: "parcel-or-4102",
            properties: {
              name: "North Pivot Parcel 4B",
              crop: "Winter Wheat",
              soilClass: "Silty Clay Loam",
              irrigation: "Center Pivot",
            },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [-123.0952, 44.9481],
                  [-123.0815, 44.9481],
                  [-123.0801, 44.9396],
                  [-123.0948, 44.9392],
                  [-123.0952, 44.9481],
                ],
                [
                  [-123.0892, 44.9449],
                  [-123.0861, 44.9449],
                  [-123.0861, 44.9428],
                  [-123.0892, 44.9428],
                  [-123.0892, 44.9449],
                ],
              ],
            },
          },
          {
            type: "Feature",
            id: "pump-station-1",
            properties: {
              name: "Wellhead & Telemetry Node",
              elevation_m: 62.4,
            },
            geometry: {
              type: "Point",
              coordinates: [-123.0877, 44.9438],
            },
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: "survey-transect",
    name: "Survey Transect",
    description: "6-station coastal ecological transect across Point Reyes.",
    category: "points",
    raw: JSON.stringify(
      {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: { station: "TR-01", habitat: "Tidal Flat", pH: 7.9 },
            geometry: { type: "Point", coordinates: [-122.9712, 38.0682] },
          },
          {
            type: "Feature",
            properties: { station: "TR-02", habitat: "Salt Marsh", pH: 7.6 },
            geometry: { type: "Point", coordinates: [-122.9668, 38.0659] },
          },
          {
            type: "Feature",
            properties: { station: "TR-03", habitat: "Coastal Scrub", pH: 6.8 },
            geometry: { type: "Point", coordinates: [-122.9614, 38.0641] },
          },
          {
            type: "Feature",
            properties: {
              station: "TR-04",
              habitat: "Grassland Ridge",
              pH: 6.4,
            },
            geometry: { type: "Point", coordinates: [-122.9559, 38.0628] },
          },
          {
            type: "Feature",
            properties: { station: "TR-05", habitat: "Bishop Pine", pH: 6.1 },
            geometry: { type: "Point", coordinates: [-122.9498, 38.0604] },
          },
          {
            type: "Feature",
            properties: { station: "TR-06", habitat: "Creek Gauge", pH: 7.1 },
            geometry: { type: "Point", coordinates: [-122.9442, 38.0579] },
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: "river-corridor",
    name: "River Corridor",
    description: "Meandering Deschutes River reach with monitoring gauges.",
    category: "line",
    raw: JSON.stringify(
      {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            id: "reach-upper",
            properties: {
              name: "Deschutes Reach 12",
              class: "Perennial",
              flow_cfs: 1420,
            },
            geometry: {
              type: "LineString",
              coordinates: [
                [-121.3185, 44.0512],
                [-121.3124, 44.0568],
                [-121.3041, 44.0595],
                [-121.2988, 44.0652],
                [-121.3016, 44.0721],
                [-121.2952, 44.0789],
                [-121.2874, 44.0835],
              ],
            },
          },
          {
            type: "Feature",
            id: "gauge-north",
            properties: { name: "USGS Gauge 14064500", status: "Active" },
            geometry: {
              type: "Point",
              coordinates: [-121.2988, 44.0652],
            },
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: "malformed-sample",
    name: "Malformed Sample",
    description:
      "Intentionally invalid GeoJSON for testing structural diagnostics.",
    category: "invalid",
    raw: `{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": { "note": "Unclosed ring & out-of-range latitude" },
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [-122.4194, 37.7749],
            [-122.4094, 95.1200],
            [-122.4094, 37.7649]
          ]
        ]
      }
    }
  ]
}`,
  },
];
