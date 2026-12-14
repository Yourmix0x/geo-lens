import {
  GeoFeature,
  GeoFeatureCollection,
  GeoGeometry,
  Position,
} from "@/types/geo";

export interface UtmCoord {
  zone: number;
  hemisphere: "N" | "S";
  easting: number;
  northing: number;
}

const WGS84_A = 6378137.0;
const WGS84_E2 = 0.00669437999014;
const UTM_K0 = 0.9996;

export function ddToDms(deg: number, isLat: boolean): string {
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = (mFloat - m) * 60;
  const hemi = isLat ? (deg >= 0 ? "N" : "S") : deg >= 0 ? "E" : "W";
  return `${d}° ${m}' ${s.toFixed(2)}" ${hemi}`;
}

export function parseDmsToDd(input: string): number {
  const trimmed = input.trim().toUpperCase();
  const numeric = Number(trimmed);
  if (!Number.isNaN(numeric) && trimmed !== "") {
    return numeric;
  }

  const match = trimmed.match(
    /^(-?\d+(?:\.\d+)?)\s*[°D]?\s*(\d+(?:\.\d+)?)?\s*['′M]?\s*(\d+(?:\.\d+)?)?\s*["″S]?\s*([NSEW])?$/,
  );
  if (!match) {
    throw new Error(`Invalid DMS format: "${input}"`);
  }

  const deg = parseFloat(match[1]);
  const min = match[2] ? parseFloat(match[2]) : 0;
  const sec = match[3] ? parseFloat(match[3]) : 0;
  const hemi = match[4];

  if (min >= 60 || sec >= 60) {
    throw new Error("Minutes and seconds must be less than 60.");
  }

  let dd = Math.abs(deg) + min / 60 + sec / 3600;
  if (deg < 0 || hemi === "S" || hemi === "W") {
    dd = -dd;
  }
  return dd;
}

export function ddToUtm(lon: number, lat: number): UtmCoord {
  if (lon < -180 || lon > 180 || lat < -80 || lat > 84) {
    throw new Error(
      "UTM is defined for latitudes [-80, 84] and longitudes [-180, 180].",
    );
  }
  const zone = Math.min(60, Math.max(1, Math.floor((lon + 180) / 6) + 1));
  const lon0 = ((zone - 1) * 6 - 180 + 3) * (Math.PI / 180);
  const latRad = lat * (Math.PI / 180);
  const lonRad = lon * (Math.PI / 180);

  const ePrime2 = WGS84_E2 / (1 - WGS84_E2);
  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * Math.sin(latRad) ** 2);
  const T = Math.tan(latRad) ** 2;
  const C = ePrime2 * Math.cos(latRad) ** 2;
  const A = Math.cos(latRad) * (lonRad - lon0);

  const M =
    WGS84_A *
    ((1 - WGS84_E2 / 4 - (3 * WGS84_E2 ** 2) / 64 - (5 * WGS84_E2 ** 3) / 256) *
      latRad -
      ((3 * WGS84_E2) / 8 +
        (3 * WGS84_E2 ** 2) / 32 +
        (45 * WGS84_E2 ** 3) / 1024) *
        Math.sin(2 * latRad) +
      ((15 * WGS84_E2 ** 2) / 256 + (45 * WGS84_E2 ** 3) / 1024) *
        Math.sin(4 * latRad) -
      ((35 * WGS84_E2 ** 3) / 3072) * Math.sin(6 * latRad));

  const easting =
    UTM_K0 *
      N *
      (A +
        ((1 - T + C) * A ** 3) / 6 +
        ((5 - 18 * T + T ** 2 + 72 * C - 58 * ePrime2) * A ** 5) / 120) +
    500000;

  let northing =
    UTM_K0 *
    (M +
      N *
        Math.tan(latRad) *
        (A ** 2 / 2 +
          ((5 - T + 9 * C + 4 * C ** 2) * A ** 4) / 24 +
          ((61 - 58 * T + T ** 2 + 600 * C - 330 * ePrime2) * A ** 6) / 720));

  const hemisphere: "N" | "S" = lat >= 0 ? "N" : "S";
  if (hemisphere === "S") {
    northing += 10000000;
  }

  return {
    zone,
    hemisphere,
    easting: Math.round(easting * 100) / 100,
    northing: Math.round(northing * 100) / 100,
  };
}

export function utmToDd(
  zone: number,
  hemisphere: "N" | "S",
  easting: number,
  northing: number,
): { lon: number; lat: number } {
  if (zone < 1 || zone > 60) {
    throw new Error("UTM zone must be between 1 and 60.");
  }
  const x = easting - 500000;
  const y = hemisphere === "S" ? northing - 10000000 : northing;

  const ePrime2 = WGS84_E2 / (1 - WGS84_E2);
  const e1 = (1 - Math.sqrt(1 - WGS84_E2)) / (1 + Math.sqrt(1 - WGS84_E2));
  const M = y / UTM_K0;
  const mu =
    M /
    (WGS84_A *
      (1 -
        WGS84_E2 / 4 -
        (3 * WGS84_E2 ** 2) / 64 -
        (5 * WGS84_E2 ** 3) / 256));

  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu);

  const N1 = WGS84_A / Math.sqrt(1 - WGS84_E2 * Math.sin(phi1) ** 2);
  const T1 = Math.tan(phi1) ** 2;
  const C1 = ePrime2 * Math.cos(phi1) ** 2;
  const R1 =
    (WGS84_A * (1 - WGS84_E2)) / (1 - WGS84_E2 * Math.sin(phi1) ** 2) ** 1.5;
  const D = x / (N1 * UTM_K0);

  const latRad =
    phi1 -
    ((N1 * Math.tan(phi1)) / R1) *
      (D ** 2 / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ePrime2) * D ** 4) / 24 +
        ((61 +
          90 * T1 +
          298 * C1 +
          45 * T1 ** 2 -
          252 * ePrime2 -
          3 * C1 ** 2) *
          D ** 6) /
          720);

  const lon0 = ((zone - 1) * 6 - 180 + 3) * (Math.PI / 180);
  const lonRad =
    lon0 +
    (D -
      ((1 + 2 * T1 + C1) * D ** 3) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ePrime2 + 24 * T1 ** 2) *
        D ** 5) /
        120) /
      Math.cos(phi1);

  return {
    lon: Math.round(lonRad * (180 / Math.PI) * 1e6) / 1e6,
    lat: Math.round(latRad * (180 / Math.PI) * 1e6) / 1e6,
  };
}

function parseCoordPair(text: string): Position {
  const parts = text.trim().split(/\s+/);
  if (parts.length < 2) {
    throw new Error(`Invalid coordinate pair "${text}"`);
  }
  const lon = Number(parts[0]);
  const lat = Number(parts[1]);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    throw new Error(`Non-numeric coordinate in "${text}"`);
  }
  if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
    throw new Error(`Coordinate out of WGS84 bounds: [${lon}, ${lat}]`);
  }
  return [lon, lat];
}

function parseCoordList(text: string): Position[] {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(parseCoordPair);
}

export function wktToGeoJson(wkt: string): GeoFeatureCollection {
  const cleaned = wkt.trim();
  const match = cleaned.match(/^(POINT|LINESTRING|POLYGON)\s*\(([\s\S]+)\)$/i);
  if (!match) {
    throw new Error(
      "Supported WKT types: POINT(...), LINESTRING(...), POLYGON((...)).",
    );
  }
  const type = match[1].toUpperCase();
  const body = match[2].trim();

  let geometry: GeoGeometry;
  if (type === "POINT") {
    geometry = { type: "Point", coordinates: parseCoordPair(body) };
  } else if (type === "LINESTRING") {
    const coords = parseCoordList(body);
    if (coords.length < 2) {
      throw new Error("WKT LINESTRING requires at least 2 points.");
    }
    geometry = { type: "LineString", coordinates: coords };
  } else {
    const ringMatches = Array.from(body.matchAll(/\(([^()]+)\)/g));
    if (ringMatches.length === 0) {
      throw new Error(
        "WKT POLYGON requires parenthesized ring(s), e.g. POLYGON((x y, ...)).",
      );
    }
    const rings = ringMatches.map((m) => {
      const ring = parseCoordList(m[1]);
      if (ring.length < 4) {
        throw new Error("Each POLYGON ring must have at least 4 coordinates.");
      }
      return ring;
    });
    geometry = { type: "Polygon", coordinates: rings };
  }

  return {
    type: "FeatureCollection",
    features: [{ type: "Feature", properties: { source: "WKT" }, geometry }],
  };
}

function geometryToWkt(geom: GeoGeometry | null): string | null {
  if (!geom) return null;
  switch (geom.type) {
    case "Point":
      return `POINT(${geom.coordinates[0]} ${geom.coordinates[1]})`;
    case "LineString":
      return `LINESTRING(${geom.coordinates.map((p) => `${p[0]} ${p[1]}`).join(", ")})`;
    case "Polygon":
      return `POLYGON(${geom.coordinates
        .map((ring) => `(${ring.map((p) => `${p[0]} ${p[1]}`).join(", ")})`)
        .join(", ")})`;
    default:
      return null;
  }
}

export function geoJsonToWkt(fc: GeoFeatureCollection | null): string {
  if (!fc || fc.features.length === 0) return "";
  return fc.features
    .map((f) => geometryToWkt(f.geometry))
    .filter((w): w is string => Boolean(w))
    .join("\n");
}

function extractFeatureVertices(
  geom: GeoGeometry | null,
  featureIndex: number,
  rows: string[],
): void {
  if (!geom) return;
  const pushPos = (type: string, [lon, lat]: Position) => {
    rows.push(`${featureIndex},${type},${lon},${lat}`);
  };
  switch (geom.type) {
    case "Point":
      pushPos("Point", geom.coordinates);
      break;
    case "MultiPoint":
    case "LineString":
      geom.coordinates.forEach((p) => pushPos(geom.type, p));
      break;
    case "MultiLineString":
    case "Polygon":
      geom.coordinates.forEach((ring) =>
        ring.forEach((p) => pushPos(geom.type, p)),
      );
      break;
    case "MultiPolygon":
      geom.coordinates.forEach((poly) =>
        poly.forEach((ring) => ring.forEach((p) => pushPos(geom.type, p))),
      );
      break;
    case "GeometryCollection":
      geom.geometries.forEach((g) =>
        extractFeatureVertices(g, featureIndex, rows),
      );
      break;
  }
}

export function geoJsonToCsv(fc: GeoFeatureCollection): string {
  const rows: string[] = ["feature_index,geometry_type,longitude,latitude"];
  fc.features.forEach((feat: GeoFeature, idx: number) => {
    extractFeatureVertices(feat.geometry, idx, rows);
  });
  return rows.join("\n");
}
