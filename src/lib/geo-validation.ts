import {
  GeoFeature,
  GeoFeatureCollection,
  GeoGeometry,
  GeoValidationError,
  GeoValidationResult,
  Position,
} from "@/types/geo";

const VALID_GEOMETRY_TYPES = new Set([
  "Point",
  "MultiPoint",
  "LineString",
  "MultiLineString",
  "Polygon",
  "MultiPolygon",
  "GeometryCollection",
]);

function isPosition(val: unknown): val is Position {
  if (!Array.isArray(val) || val.length < 2) return false;
  const [lon, lat] = val;
  return (
    typeof lon === "number" &&
    Number.isFinite(lon) &&
    typeof lat === "number" &&
    Number.isFinite(lat)
  );
}

function validatePositionBounds(
  pos: unknown,
  path: string,
  errors: GeoValidationError[],
): boolean {
  if (!isPosition(pos)) {
    errors.push({
      path,
      message: "Expected [longitude, latitude] numeric coordinate pair.",
    });
    return false;
  }
  const [lon, lat] = pos;
  if (lon < -180 || lon > 180) {
    errors.push({
      path,
      message: `Longitude ${lon} is out of WGS84 bounds [-180, 180].`,
    });
    return false;
  }
  if (lat < -90 || lat > 90) {
    errors.push({
      path,
      message: `Latitude ${lat} is out of WGS84 bounds [-90, 90].`,
    });
    return false;
  }
  return true;
}

function validateRing(
  ring: unknown,
  path: string,
  errors: GeoValidationError[],
): void {
  if (!Array.isArray(ring) || ring.length < 4) {
    errors.push({
      path,
      message: "Polygon linear ring must have at least 4 positions.",
    });
    return;
  }
  ring.forEach((pos, idx) =>
    validatePositionBounds(pos, `${path}[${idx}]`, errors),
  );
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (
    isPosition(first) &&
    isPosition(last) &&
    (first[0] !== last[0] || first[1] !== last[1])
  ) {
    errors.push({
      path,
      message:
        "Polygon ring must be closed (first and last positions must match).",
    });
  }
}

function validateGeometry(
  geom: unknown,
  path: string,
  errors: GeoValidationError[],
  types: Set<string>,
): void {
  if (geom === null) return;
  if (typeof geom !== "object" || Array.isArray(geom)) {
    errors.push({ path, message: "Geometry must be a JSON object or null." });
    return;
  }
  const obj = geom as Record<string, unknown>;
  if (typeof obj.type !== "string" || !VALID_GEOMETRY_TYPES.has(obj.type)) {
    errors.push({
      path: `${path}.type`,
      message: `Invalid or missing geometry type "${String(obj.type)}".`,
    });
    return;
  }
  types.add(obj.type);

  if (obj.type === "GeometryCollection") {
    if (!Array.isArray(obj.geometries)) {
      errors.push({
        path: `${path}.geometries`,
        message: "GeometryCollection requires a geometries array.",
      });
      return;
    }
    obj.geometries.forEach((child, i) =>
      validateGeometry(child, `${path}.geometries[${i}]`, errors, types),
    );
    return;
  }

  const coords = obj.coordinates;
  if (!Array.isArray(coords) && obj.type !== "Point") {
    errors.push({
      path: `${path}.coordinates`,
      message: `${obj.type} requires a coordinates array.`,
    });
    return;
  }

  switch (obj.type) {
    case "Point":
      validatePositionBounds(coords, `${path}.coordinates`, errors);
      break;
    case "MultiPoint":
      (coords as unknown[]).forEach((pos, i) =>
        validatePositionBounds(pos, `${path}.coordinates[${i}]`, errors),
      );
      break;
    case "LineString":
      if ((coords as unknown[]).length < 2) {
        errors.push({
          path: `${path}.coordinates`,
          message: "LineString must contain at least 2 positions.",
        });
      }
      (coords as unknown[]).forEach((pos, i) =>
        validatePositionBounds(pos, `${path}.coordinates[${i}]`, errors),
      );
      break;
    case "MultiLineString":
      (coords as unknown[]).forEach((line, i) => {
        if (!Array.isArray(line) || line.length < 2) {
          errors.push({
            path: `${path}.coordinates[${i}]`,
            message:
              "Each LineString in MultiLineString must have >= 2 positions.",
          });
          return;
        }
        line.forEach((pos, j) =>
          validatePositionBounds(
            pos,
            `${path}.coordinates[${i}][${j}]`,
            errors,
          ),
        );
      });
      break;
    case "Polygon":
      if ((coords as unknown[]).length < 1) {
        errors.push({
          path: `${path}.coordinates`,
          message: "Polygon must contain at least one linear ring.",
        });
      }
      (coords as unknown[]).forEach((ring, i) =>
        validateRing(ring, `${path}.coordinates[${i}]`, errors),
      );
      break;
    case "MultiPolygon":
      (coords as unknown[]).forEach((poly, i) => {
        if (!Array.isArray(poly) || poly.length < 1) {
          errors.push({
            path: `${path}.coordinates[${i}]`,
            message: "Each Polygon in MultiPolygon must have >= 1 linear ring.",
          });
          return;
        }
        poly.forEach((ring, j) =>
          validateRing(ring, `${path}.coordinates[${i}][${j}]`, errors),
        );
      });
      break;
  }
}

function getJsonSyntaxLine(raw: string, errorMsg: string): number | undefined {
  const posMatch = errorMsg.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    return raw.slice(0, pos).split("\n").length;
  }
  const lineMatch = errorMsg.match(/line\s+(\d+)/i);
  if (lineMatch) {
    return Number(lineMatch[1]);
  }
  return undefined;
}

export function validateGeoJSON(raw: string): GeoValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      errors: [{ path: "root", message: "Input is empty." }],
      featureCount: 0,
      geometryTypes: [],
      parsed: null,
    };
  }

  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON syntax";
    return {
      valid: false,
      errors: [
        {
          path: "JSON",
          message,
          line: getJsonSyntaxLine(trimmed, message),
        },
      ],
      featureCount: 0,
      geometryTypes: [],
      parsed: null,
    };
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      valid: false,
      errors: [
        { path: "root", message: "GeoJSON root must be a JSON object." },
      ],
      featureCount: 0,
      geometryTypes: [],
      parsed: null,
    };
  }

  const root = data as Record<string, unknown>;
  const errors: GeoValidationError[] = [];
  const types = new Set<string>();
  let normalized: GeoFeatureCollection | null = null;

  if (root.type === "FeatureCollection") {
    if (!Array.isArray(root.features)) {
      errors.push({
        path: "features",
        message: "FeatureCollection must have a 'features' array.",
      });
    } else {
      root.features.forEach((feat, i) => {
        if (!feat || typeof feat !== "object" || Array.isArray(feat)) {
          errors.push({
            path: `features[${i}]`,
            message: "Each feature must be a JSON object.",
          });
          return;
        }
        const f = feat as Record<string, unknown>;
        if (f.type !== "Feature") {
          errors.push({
            path: `features[${i}].type`,
            message: `Expected type "Feature", got "${String(f.type)}".`,
          });
        }
        if (!("geometry" in f)) {
          errors.push({
            path: `features[${i}].geometry`,
            message: "Feature is missing 'geometry' field.",
          });
        } else {
          validateGeometry(
            f.geometry,
            `features[${i}].geometry`,
            errors,
            types,
          );
        }
      });

      if (errors.length === 0) {
        normalized = root as unknown as GeoFeatureCollection;
      }
    }
  } else if (root.type === "Feature") {
    if (!("geometry" in root)) {
      errors.push({
        path: "geometry",
        message: "Feature is missing 'geometry' field.",
      });
    } else {
      validateGeometry(root.geometry, "geometry", errors, types);
    }
    if (errors.length === 0) {
      normalized = {
        type: "FeatureCollection",
        features: [root as unknown as GeoFeature],
      };
    }
  } else if (
    typeof root.type === "string" &&
    VALID_GEOMETRY_TYPES.has(root.type)
  ) {
    validateGeometry(root, "root", errors, types);
    if (errors.length === 0) {
      normalized = {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {},
            geometry: root as unknown as GeoGeometry,
          },
        ],
      };
    }
  } else {
    errors.push({
      path: "type",
      message: `Unsupported or missing GeoJSON root type "${String(root.type)}".`,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    featureCount: normalized ? normalized.features.length : 0,
    geometryTypes: Array.from(types),
    parsed: normalized,
  };
}
