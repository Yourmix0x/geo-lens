"use client";

import * as React from "react";
import { Crosshair, Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BoundingBox,
  GeoFeatureCollection,
  GeoGeometry,
  Position,
} from "@/types/geo";

interface VectorViewportProps {
  geojson: GeoFeatureCollection | null;
  bbox: BoundingBox | null;
}

const SVG_WIDTH = 640;
const SVG_HEIGHT = 440;
const PADDING = 40;

interface Projection {
  project: (pos: Position) => [number, number];
  unproject: (x: number, y: number) => [number, number];
  lonTicks: number[];
  latTicks: number[];
}

function buildProjection(bbox: BoundingBox | null): Projection {
  const [minLon, minLat, maxLon, maxLat] = bbox ?? [-180, -85, 180, 85];
  const centerLat = ((minLat + maxLat) / 2) * (Math.PI / 180);
  const cosLat = Math.max(0.2, Math.cos(centerLat));

  const rawSpanLon = Math.max(1e-5, maxLon - minLon);
  const rawSpanLat = Math.max(1e-5, maxLat - minLat);

  const availW = SVG_WIDTH - PADDING * 2;
  const availH = SVG_HEIGHT - PADDING * 2;

  const adjustedSpanLon = rawSpanLon * cosLat;
  const scale = Math.min(availW / adjustedSpanLon, availH / rawSpanLat);

  const drawnW = adjustedSpanLon * scale;
  const drawnH = rawSpanLat * scale;
  const offsetX = PADDING + (availW - drawnW) / 2;
  const offsetY = PADDING + (availH - drawnH) / 2;

  const project = ([lon, lat]: Position): [number, number] => {
    const x = offsetX + (lon - minLon) * cosLat * scale;
    const y = offsetY + (maxLat - lat) * scale;
    return [x, y];
  };

  const unproject = (x: number, y: number): [number, number] => {
    const lon = minLon + (x - offsetX) / (cosLat * scale);
    const lat = maxLat - (y - offsetY) / scale;
    return [lon, lat];
  };

  const lonTicks = Array.from({ length: 5 }, (_, i) => minLon + (rawSpanLon * i) / 4);
  const latTicks = Array.from({ length: 5 }, (_, i) => minLat + (rawSpanLat * i) / 4);

  return { project, unproject, lonTicks, latTicks };
}

function ringToPath(ring: Position[], project: Projection["project"]): string {
  if (ring.length === 0) return "";
  return (
    ring
      .map((pos, idx) => {
        const [x, y] = project(pos);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(" ") + " Z"
  );
}

function lineToPath(line: Position[], project: Projection["project"]): string {
  if (line.length === 0) return "";
  return line
    .map((pos, idx) => {
      const [x, y] = project(pos);
      return `${idx === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}

function renderGeometry(
  geom: GeoGeometry | null,
  project: Projection["project"],
  keyPrefix: string,
  zoom: number
): React.ReactNode {
  if (!geom) return null;
  const strokeW = 1.8 / zoom;
  const vertexR = 2.6 / zoom;
  const pointR = 5 / zoom;

  switch (geom.type) {
    case "Point": {
      const [cx, cy] = project(geom.coordinates);
      return (
        <g key={keyPrefix}>
          <circle
            cx={cx}
            cy={cy}
            r={pointR * 1.6}
            className="fill-emerald-400/20"
          />
          <circle
            cx={cx}
            cy={cy}
            r={pointR}
            className="fill-emerald-400 stroke-slate-950"
            strokeWidth={strokeW}
          />
        </g>
      );
    }
    case "MultiPoint":
      return (
        <g key={keyPrefix}>
          {geom.coordinates.map((pos, i) => {
            const [cx, cy] = project(pos);
            return (
              <circle
                key={`${keyPrefix}-mp-${i}`}
                cx={cx}
                cy={cy}
                r={pointR}
                className="fill-emerald-400 stroke-slate-950"
                strokeWidth={strokeW}
              />
            );
          })}
        </g>
      );
    case "LineString":
      return (
        <g key={keyPrefix}>
          <path
            d={lineToPath(geom.coordinates, project)}
            fill="none"
            className="stroke-sky-400"
            strokeWidth={strokeW * 1.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {geom.coordinates.map((pos, i) => {
            const [cx, cy] = project(pos);
            return (
              <circle
                key={`${keyPrefix}-lv-${i}`}
                cx={cx}
                cy={cy}
                r={vertexR}
                className="fill-sky-200 stroke-slate-950"
                strokeWidth={strokeW * 0.6}
              />
            );
          })}
        </g>
      );
    case "MultiLineString":
      return (
        <g key={keyPrefix}>
          {geom.coordinates.map((line, i) => (
            <path
              key={`${keyPrefix}-ml-${i}`}
              d={lineToPath(line, project)}
              fill="none"
              className="stroke-sky-400"
              strokeWidth={strokeW * 1.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      );
    case "Polygon": {
      const d = geom.coordinates.map((r) => ringToPath(r, project)).join(" ");
      return (
        <g key={keyPrefix}>
          <path
            d={d}
            fillRule="evenodd"
            className="fill-emerald-500/20 stroke-emerald-400"
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          {geom.coordinates.flat().map((pos, i) => {
            const [cx, cy] = project(pos);
            return (
              <circle
                key={`${keyPrefix}-pv-${i}`}
                cx={cx}
                cy={cy}
                r={vertexR}
                className="fill-emerald-200 stroke-slate-950"
                strokeWidth={strokeW * 0.6}
              />
            );
          })}
        </g>
      );
    }
    case "MultiPolygon":
      return (
        <g key={keyPrefix}>
          {geom.coordinates.map((poly, i) => {
            const d = poly.map((r) => ringToPath(r, project)).join(" ");
            return (
              <path
                key={`${keyPrefix}-mpoly-${i}`}
                d={d}
                fillRule="evenodd"
                className="fill-emerald-500/20 stroke-emerald-400"
                strokeWidth={strokeW}
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      );
    case "GeometryCollection":
      return (
        <g key={keyPrefix}>
          {geom.geometries.map((child, i) =>
            renderGeometry(child, project, `${keyPrefix}-gc-${i}`, zoom)
          )}
        </g>
      );
  }
}

export function VectorViewport({ geojson, bbox }: VectorViewportProps) {
  const [zoom, setZoom] = React.useState(1);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [dragging, setDragging] = React.useState(false);
  const dragOrigin = React.useRef<{ x: number; y: number } | null>(null);
  const [hoverSvg, setHoverSvg] = React.useState<{ x: number; y: number } | null>(
    null
  );

  const projection = React.useMemo(() => buildProjection(bbox), [bbox]);

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const toSceneCoords = (
    e: React.MouseEvent<SVGSVGElement>
  ): { x: number; y: number } | null => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const svgX = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const svgY = ((e.clientY - rect.top) / rect.height) * SVG_HEIGHT;
    const cx = SVG_WIDTH / 2;
    const cy = SVG_HEIGHT / 2;
    return {
      x: (svgX - cx - pan.x) / zoom + cx,
      y: (svgY - cy - pan.y) / zoom + cy,
    };
  };

  const hoverLonLat = React.useMemo(() => {
    if (!hoverSvg || !bbox) return null;
    return projection.unproject(hoverSvg.x, hoverSvg.y);
  }, [hoverSvg, bbox, projection]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Crosshair className="h-3.5 w-3.5 text-emerald-400" />
          <span>Pure SVG Projection (WGS84 Equirectangular)</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="xs"
            onClick={() => setZoom((z) => Math.max(0.5, +(z / 1.35).toFixed(2)))}
            title="Zoom out"
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span className="min-w-12 text-center font-mono text-xs text-slate-300">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="outline"
            size="xs"
            onClick={() => setZoom((z) => Math.min(12, +(z * 1.35).toFixed(2)))}
            title="Zoom in"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="xs" onClick={handleReset} title="Reset view">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className={`block h-[360px] w-full select-none ${
            dragging ? "cursor-grabbing" : "cursor-crosshair"
          }`}
          onMouseDown={(e) => {
            setDragging(true);
            dragOrigin.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
          }}
          onMouseMove={(e) => {
            if (dragging && dragOrigin.current) {
              setPan({
                x: e.clientX - dragOrigin.current.x,
                y: e.clientY - dragOrigin.current.y,
              });
            }
            const pt = toSceneCoords(e);
            if (pt) setHoverSvg(pt);
          }}
          onMouseUp={() => {
            setDragging(false);
            dragOrigin.current = null;
          }}
          onMouseLeave={() => {
            setDragging(false);
            dragOrigin.current = null;
            setHoverSvg(null);
          }}
        >
          <g
            transform={`translate(${SVG_WIDTH / 2 + pan.x}, ${
              SVG_HEIGHT / 2 + pan.y
            }) scale(${zoom}) translate(${-SVG_WIDTH / 2}, ${-SVG_HEIGHT / 2})`}
          >
            {/* Graticule Grid */}
            {projection.lonTicks.map((lon, i) => {
              const [x] = projection.project([lon, bbox ? bbox[1] : 0]);
              return (
                <g key={`lon-grid-${i}`}>
                  <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={SVG_HEIGHT}
                    className="stroke-slate-800/80"
                    strokeDasharray="3 3"
                    strokeWidth={1 / zoom}
                  />
                  <text
                    x={x + 4 / zoom}
                    y={SVG_HEIGHT - 8 / zoom}
                    className="fill-slate-500 font-mono"
                    fontSize={9 / zoom}
                  >
                    {lon.toFixed(3)}°
                  </text>
                </g>
              );
            })}

            {projection.latTicks.map((lat, i) => {
              const [, y] = projection.project([bbox ? bbox[0] : 0, lat]);
              return (
                <g key={`lat-grid-${i}`}>
                  <line
                    x1={0}
                    y1={y}
                    x2={SVG_WIDTH}
                    y2={y}
                    className="stroke-slate-800/80"
                    strokeDasharray="3 3"
                    strokeWidth={1 / zoom}
                  />
                  <text
                    x={6 / zoom}
                    y={y - 4 / zoom}
                    className="fill-slate-500 font-mono"
                    fontSize={9 / zoom}
                  >
                    {lat.toFixed(3)}°
                  </text>
                </g>
              );
            })}

            {/* Vector Features */}
            {geojson?.features.map((feat, idx) =>
              renderGeometry(feat.geometry, projection.project, `feat-${idx}`, zoom)
            )}

            {/* Hover Crosshair */}
            {hoverSvg && (
              <g pointerEvents="none">
                <line
                  x1={hoverSvg.x}
                  y1={0}
                  x2={hoverSvg.x}
                  y2={SVG_HEIGHT}
                  className="stroke-amber-400/50"
                  strokeWidth={0.9 / zoom}
                  strokeDasharray="4 4"
                />
                <line
                  x1={0}
                  y1={hoverSvg.y}
                  x2={SVG_WIDTH}
                  y2={hoverSvg.y}
                  className="stroke-amber-400/50"
                  strokeWidth={0.9 / zoom}
                  strokeDasharray="4 4"
                />
              </g>
            )}
          </g>
        </svg>

        {!geojson && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/75 text-xs text-slate-400">
            Provide valid GeoJSON to render vector geometry
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-900/90 px-3 py-1.5 font-mono text-[11px] text-slate-300">
          <span>
            {hoverLonLat
              ? `Lon: ${hoverLonLat[0].toFixed(6)}°  Lat: ${hoverLonLat[1].toFixed(
                  6
                )}°`
              : "Hover canvas for Lon / Lat readout • Drag to pan"}
          </span>
          <span className="text-slate-500">SVG 640×440</span>
        </div>
      </div>
    </div>
  );
}
