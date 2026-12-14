import {
  BoundingBox,
  GeoFeatureCollection,
  GeoGeometry,
  Position,
  SpatialMetrics,
} from "@/types/geo";

const EARTH_RADIUS_KM = 6371.0088;
const DEG_TO_RAD = Math.PI / 180;

export function haversineDistanceKm(a: Position, b: Position): number {
  const lat1 = a[1] * DEG_TO_RAD;
  const lat2 = b[1] * DEG_TO_RAD;
  const dLat = (b[1] - a[1]) * DEG_TO_RAD;
  const dLon = (b[0] - a[0]) * DEG_TO_RAD;

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function ringLengthKm(ring: Position[]): number {
  let total = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    total += haversineDistanceKm(ring[i], ring[i + 1]);
  }
  return total;
}

/**
 * Spherical excess geodesic area on a sphere of radius EARTH_RADIUS_KM
 * (Chamberlain & Duquette, 2007). Returns area in square kilometers.
 */
function sphericalRingAreaKm2(ring: Position[]): number {
  if (ring.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % ring.length];
    const lon1 = p1[0] * DEG_TO_RAD;
    const lat1 = p1[1] * DEG_TO_RAD;
    const lon2 = p2[0] * DEG_TO_RAD;
    const lat2 = p2[1] * DEG_TO_RAD;
    sum += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs((sum * EARTH_RADIUS_KM * EARTH_RADIUS_KM) / 2);
}

function polygonAreaKm2(rings: Position[][]): number {
  if (rings.length === 0) return 0;
  let area = sphericalRingAreaKm2(rings[0]);
  for (let i = 1; i < rings.length; i++) {
    area -= sphericalRingAreaKm2(rings[i]);
  }
  return Math.max(0, area);
}

function collectPositionsFromGeometry(
  geom: GeoGeometry | null,
  out: Position[],
  types: Set<string>
): void {
  if (!geom) return;
  types.add(geom.type);
  switch (geom.type) {
    case "Point":
      out.push(geom.coordinates);
      break;
    case "MultiPoint":
    case "LineString":
      out.push(...geom.coordinates);
      break;
    case "MultiLineString":
    case "Polygon":
      for (const ring of geom.coordinates) {
        out.push(...ring);
      }
      break;
    case "MultiPolygon":
      for (const poly of geom.coordinates) {
        for (const ring of poly) {
          out.push(...ring);
        }
      }
      break;
    case "GeometryCollection":
      for (const child of geom.geometries) {
        collectPositionsFromGeometry(child, out, types);
      }
      break;
  }
}

function computeGeometryMetrics(geom: GeoGeometry | null): {
  lengthKm: number;
  areaKm2: number;
} {
  if (!geom) return { lengthKm: 0, areaKm2: 0 };
  switch (geom.type) {
    case "Point":
    case "MultiPoint":
      return { lengthKm: 0, areaKm2: 0 };
    case "LineString":
      return { lengthKm: ringLengthKm(geom.coordinates), areaKm2: 0 };
    case "MultiLineString":
      return {
        lengthKm: geom.coordinates.reduce((acc, l) => acc + ringLengthKm(l), 0),
        areaKm2: 0,
      };
    case "Polygon":
      return {
        lengthKm: geom.coordinates.reduce((acc, r) => acc + ringLengthKm(r), 0),
        areaKm2: polygonAreaKm2(geom.coordinates),
      };
    case "MultiPolygon":
      return geom.coordinates.reduce(
        (acc, poly) => ({
          lengthKm:
            acc.lengthKm + poly.reduce((s, r) => s + ringLengthKm(r), 0),
          areaKm2: acc.areaKm2 + polygonAreaKm2(poly),
        }),
        { lengthKm: 0, areaKm2: 0 }
      );
    case "GeometryCollection":
      return geom.geometries.reduce(
        (acc, child) => {
          const m = computeGeometryMetrics(child);
          return {
            lengthKm: acc.lengthKm + m.lengthKm,
            areaKm2: acc.areaKm2 + m.areaKm2,
          };
        },
        { lengthKm: 0, areaKm2: 0 }
      );
  }
}

export function computeBBox(positions: Position[]): BoundingBox | null {
  if (positions.length === 0) return null;
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;

  for (const [lon, lat] of positions) {
    if (lon < minLon) minLon = lon;
    if (lat < minLat) minLat = lat;
    if (lon > maxLon) maxLon = lon;
    if (lat > maxLat) maxLat = lat;
  }
  return [minLon, minLat, maxLon, maxLat];
}

export function computeCentroid(positions: Position[]): [number, number] | null {
  if (positions.length === 0) return null;
  let sumLon = 0;
  let sumLat = 0;
  for (const [lon, lat] of positions) {
    sumLon += lon;
    sumLat += lat;
  }
  return [sumLon / positions.length, sumLat / positions.length];
}

export function computeSpatialMetrics(
  fc: GeoFeatureCollection | null
): SpatialMetrics {
  if (!fc) {
    return {
      featureCount: 0,
      vertexCount: 0,
      geometryTypes: [],
      bbox: null,
      centroid: null,
      lengthKm: 0,
      areaKm2: 0,
    };
  }

  const positions: Position[] = [];
  const types = new Set<string>();
  let lengthKm = 0;
  let areaKm2 = 0;

  for (const feature of fc.features) {
    collectPositionsFromGeometry(feature.geometry, positions, types);
    const gm = computeGeometryMetrics(feature.geometry);
    lengthKm += gm.lengthKm;
    areaKm2 += gm.areaKm2;
  }

  return {
    featureCount: fc.features.length,
    vertexCount: positions.length,
    geometryTypes: Array.from(types),
    bbox: computeBBox(positions),
    centroid: computeCentroid(positions),
    lengthKm,
    areaKm2,
  };
}
