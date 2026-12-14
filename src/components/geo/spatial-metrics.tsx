"use client";

import * as React from "react";
import {
  Copy,
  Compass,
  Layers,
  Maximize2,
  Ruler,
  Shapes,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SpatialMetrics as SpatialMetricsType } from "@/types/geo";

type UnitSystem = "metric-km" | "metric-ha" | "imperial";

interface SpatialMetricsProps {
  metrics: SpatialMetricsType;
  isValid: boolean;
}

const UNIT_OPTIONS: { id: UnitSystem; label: string }[] = [
  { id: "metric-km", label: "km / km²" },
  { id: "metric-ha", label: "m / hectares" },
  { id: "imperial", label: "miles / acres" },
];

function formatLength(km: number, unit: UnitSystem): string {
  if (km === 0) return "—";
  switch (unit) {
    case "metric-km":
      return `${km.toFixed(3)} km`;
    case "metric-ha":
      return `${(km * 1000).toFixed(1)} m`;
    case "imperial":
      return `${(km * 0.621371).toFixed(3)} mi`;
  }
}

function formatArea(km2: number, unit: UnitSystem): string {
  if (km2 === 0) return "—";
  switch (unit) {
    case "metric-km":
      return `${km2.toFixed(4)} km²`;
    case "metric-ha":
      return `${(km2 * 100).toFixed(2)} ha`;
    case "imperial":
      return `${(km2 * 247.1054).toFixed(2)} ac`;
  }
}

export function SpatialMetricsPanel({ metrics, isValid }: SpatialMetricsProps) {
  const [unit, setUnit] = React.useState<UnitSystem>("metric-km");

  const copyValue = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`Copied ${label} to clipboard`);
    } catch {
      toast.error("Clipboard access unavailable");
    }
  };

  const bboxText = metrics.bbox
    ? metrics.bbox.map((n) => n.toFixed(5)).join(", ")
    : "—";

  const centroidText = metrics.centroid
    ? `${metrics.centroid[0].toFixed(6)}, ${metrics.centroid[1].toFixed(6)}`
    : "—";

  const lengthText = formatLength(metrics.lengthKm, unit);
  const areaText = formatArea(metrics.areaKm2, unit);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Compass className="h-3.5 w-3.5 text-emerald-400" />
          <span>WGS84 Geodesic Metrics</span>
        </div>
        <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
          {UNIT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setUnit(opt.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                unit === opt.id
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {!isValid && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          Fix GeoJSON validation errors in the editor to compute spatial metrics.
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-emerald-400" />
                Feature Count
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {metrics.vertexCount} vertices
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-2xl font-semibold text-slate-100">
              {metrics.featureCount}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <Shapes className="h-3.5 w-3.5 text-emerald-400" />
              Geometry Types
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {metrics.geometryTypes.length > 0 ? (
              metrics.geometryTypes.map((type) => (
                <Badge key={type} variant="secondary" className="font-mono text-[11px]">
                  {type}
                </Badge>
              ))
            ) : (
              <span className="font-mono text-sm text-slate-500">—</span>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span className="flex items-center gap-1.5">
                <Ruler className="h-3.5 w-3.5 text-emerald-400" />
                Perimeter / Length
              </span>
              {lengthText !== "—" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-slate-400 hover:text-emerald-300"
                  onClick={() => copyValue("Length", lengthText)}
                  title="Copy length"
                >
                  <Copy className="h-3 w-3" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-lg font-semibold text-slate-100">
              {lengthText}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span className="flex items-center gap-1.5">
                <Maximize2 className="h-3.5 w-3.5 text-emerald-400" />
                Geodesic Area
              </span>
              {areaText !== "—" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-slate-400 hover:text-emerald-300"
                  onClick={() => copyValue("Area", areaText)}
                  title="Copy area"
                >
                  <Copy className="h-3 w-3" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-lg font-semibold text-slate-100">
              {areaText}
            </div>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span className="flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-emerald-400" />
                Centroid (Lon, Lat)
              </span>
              {metrics.centroid && (
                <Button
                  variant="ghost"
                  size="xs"
                  className="h-6 px-2 text-slate-400 hover:text-emerald-300"
                  onClick={() => copyValue("Centroid", centroidText)}
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-sm text-emerald-300">{centroidText}</div>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Bounding Box [minLon, minLat, maxLon, maxLat]</span>
              {metrics.bbox && (
                <Button
                  variant="ghost"
                  size="xs"
                  className="h-6 px-2 text-slate-400 hover:text-emerald-300"
                  onClick={() => copyValue("Bounding Box", `[${bboxText}]`)}
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="break-all font-mono text-xs text-slate-300">
              {metrics.bbox ? `[${bboxText}]` : "—"}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
