export type Position = [number, number] | [number, number, number];

export type GeoGeometryType =
  | "Point"
  | "MultiPoint"
  | "LineString"
  | "MultiLineString"
  | "Polygon"
  | "MultiPolygon"
  | "GeometryCollection";

export interface PointGeometry {
  type: "Point";
  coordinates: Position;
}

export interface MultiPointGeometry {
  type: "MultiPoint";
  coordinates: Position[];
}

export interface LineStringGeometry {
  type: "LineString";
  coordinates: Position[];
}

export interface MultiLineStringGeometry {
  type: "MultiLineString";
  coordinates: Position[][];
}

export interface PolygonGeometry {
  type: "Polygon";
  coordinates: Position[][];
}

export interface MultiPolygonGeometry {
  type: "MultiPolygon";
  coordinates: Position[][][];
}

export interface GeometryCollection {
  type: "GeometryCollection";
  geometries: GeoGeometry[];
}

export type GeoGeometry =
  | PointGeometry
  | MultiPointGeometry
  | LineStringGeometry
  | MultiLineStringGeometry
  | PolygonGeometry
  | MultiPolygonGeometry
  | GeometryCollection;

export interface GeoFeature {
  type: "Feature";
  id?: string | number;
  properties: Record<string, unknown> | null;
  geometry: GeoGeometry | null;
}

export interface GeoFeatureCollection {
  type: "FeatureCollection";
  features: GeoFeature[];
}

export type GeoJSONData = GeoFeatureCollection | GeoFeature | GeoGeometry;

/** [minLon, minLat, maxLon, maxLat] */
export type BoundingBox = [number, number, number, number];

export interface GeoValidationError {
  path: string;
  message: string;
  line?: number;
}

export interface GeoValidationResult {
  valid: boolean;
  errors: GeoValidationError[];
  featureCount: number;
  geometryTypes: string[];
  parsed: GeoFeatureCollection | null;
}

export interface SpatialMetrics {
  featureCount: number;
  vertexCount: number;
  geometryTypes: string[];
  bbox: BoundingBox | null;
  centroid: [number, number] | null;
  lengthKm: number;
  areaKm2: number;
}

export interface SampleDataset {
  id: string;
  name: string;
  description: string;
  category: "polygon" | "points" | "line" | "invalid";
  raw: string;
}

export interface SavedWorkspace {
  id: string;
  name: string;
  updatedAt: string;
  raw: string;
}
