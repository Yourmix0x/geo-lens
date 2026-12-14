"use client";

import * as React from "react";
import { ArrowRightLeft, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ddToDms,
  ddToUtm,
  geoJsonToWkt,
  parseDmsToDd,
  utmToDd,
  wktToGeoJson,
} from "@/lib/geo-parsers";
import { GeoFeatureCollection } from "@/types/geo";

interface CoordConverterProps {
  geojson: GeoFeatureCollection | null;
  onLoadGeoJson: (fc: GeoFeatureCollection) => void;
}

export function CoordConverter({
  geojson,
  onLoadGeoJson,
}: CoordConverterProps) {
  const [lonInput, setLonInput] = React.useState("-123.087700");
  const [latInput, setLatInput] = React.useState("44.943800");
  const [dmsLon, setDmsLon] = React.useState(() => ddToDms(-123.0877, false));
  const [dmsLat, setDmsLat] = React.useState(() => ddToDms(44.9438, true));
  const [utmZone, setUtmZone] = React.useState("10");
  const [utmHemi, setUtmHemi] = React.useState<"N" | "S">("N");
  const [utmEasting, setUtmEasting] = React.useState("493079.13");
  const [utmNorthing, setUtmNorthing] = React.useState("4976765.41");
  const [coordError, setCoordError] = React.useState<string | null>(null);

  const [wktInput, setWktInput] = React.useState(
    "POLYGON((-123.0952 44.9481, -123.0815 44.9481, -123.0801 44.9396, -123.0948 44.9392, -123.0952 44.9481))"
  );
  const [wktError, setWktError] = React.useState<string | null>(null);

  const syncFromDd = (lon: number, lat: number) => {
    try {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
        throw new Error("Longitude and Latitude must be valid numbers.");
      }
      if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
        throw new Error("Coordinates out of WGS84 bounds.");
      }
      setDmsLon(ddToDms(lon, false));
      setDmsLat(ddToDms(lat, true));
      const utm = ddToUtm(lon, lat);
      setUtmZone(String(utm.zone));
      setUtmHemi(utm.hemisphere);
      setUtmEasting(String(utm.easting));
      setUtmNorthing(String(utm.northing));
      setCoordError(null);
    } catch (err) {
      setCoordError(err instanceof Error ? err.message : "Conversion failed");
    }
  };

  const handleApplyDms = () => {
    try {
      const lon = parseDmsToDd(dmsLon);
      const lat = parseDmsToDd(dmsLat);
      setLonInput(lon.toFixed(6));
      setLatInput(lat.toFixed(6));
      syncFromDd(lon, lat);
      toast.success("Converted DMS to DD & UTM");
    } catch (err) {
      setCoordError(err instanceof Error ? err.message : "Invalid DMS input");
    }
  };

  const handleApplyUtm = () => {
    try {
      const zone = Number(utmZone);
      const easting = Number(utmEasting);
      const northing = Number(utmNorthing);
      if (!Number.isFinite(zone) || !Number.isFinite(easting) || !Number.isFinite(northing)) {
        throw new Error("UTM zone, easting, and northing must be numeric.");
      }
      const { lon, lat } = utmToDd(zone, utmHemi, easting, northing);
      setLonInput(lon.toFixed(6));
      setLatInput(lat.toFixed(6));
      syncFromDd(lon, lat);
      toast.success("Converted UTM to DD & DMS");
    } catch (err) {
      setCoordError(err instanceof Error ? err.message : "Invalid UTM input");
    }
  };

  const handleLoadWkt = () => {
    try {
      const fc = wktToGeoJson(wktInput);
      setWktError(null);
      onLoadGeoJson(fc);
      toast.success("Loaded WKT geometry into editor & viewport");
    } catch (err) {
      setWktError(err instanceof Error ? err.message : "Invalid WKT syntax");
    }
  };

  const handleExtractFromEditor = () => {
    if (!geojson) {
      toast.error("Editor GeoJSON is invalid or empty");
      return;
    }
    const wkt = geoJsonToWkt(geojson);
    if (!wkt) {
      toast.error("No Point/LineString/Polygon geometries found to serialize");
      return;
    }
    setWktInput(wkt);
    setWktError(null);
    toast.success("Serialized GeoJSON to WKT");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <ArrowRightLeft className="h-3.5 w-3.5 text-emerald-400" />
            Coordinate Format Converter (DD ↔ DMS ↔ UTM)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {coordError && (
            <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {coordError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Decimal Lon
              </label>
              <Input
                value={lonInput}
                onChange={(e) => {
                  setLonInput(e.target.value);
                  syncFromDd(Number(e.target.value), Number(latInput));
                }}
                className="font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Decimal Lat
              </label>
              <Input
                value={latInput}
                onChange={(e) => {
                  setLatInput(e.target.value);
                  syncFromDd(Number(lonInput), Number(e.target.value));
                }}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800/80 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-400">
                Degrees Minutes Seconds (DMS)
              </span>
              <Button variant="outline" size="xs" onClick={handleApplyDms}>
                Apply DMS
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={dmsLon}
                onChange={(e) => setDmsLon(e.target.value)}
                className="font-mono text-xs"
                placeholder={`123° 5' 15.72" W`}
              />
              <Input
                value={dmsLat}
                onChange={(e) => setDmsLat(e.target.value)}
                className="font-mono text-xs"
                placeholder={`44° 56' 37.68" N`}
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800/80 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-400">
                UTM (WGS84)
              </span>
              <Button variant="outline" size="xs" onClick={handleApplyUtm}>
                Apply UTM
              </Button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <Input
                value={utmZone}
                onChange={(e) => setUtmZone(e.target.value)}
                className="font-mono text-xs"
                placeholder="Zone"
              />
              <select
                value={utmHemi}
                onChange={(e) => setUtmHemi(e.target.value as "N" | "S")}
                className="h-9 rounded-md border border-slate-800 bg-slate-950 px-2 font-mono text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              >
                <option value="N">N</option>
                <option value="S">S</option>
              </select>
              <Input
                value={utmEasting}
                onChange={(e) => setUtmEasting(e.target.value)}
                className="font-mono text-xs"
                placeholder="Easting"
              />
              <Input
                value={utmNorthing}
                onChange={(e) => setUtmNorthing(e.target.value)}
                className="font-mono text-xs"
                placeholder="Northing"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium text-slate-300">
            WKT ↔ GeoJSON Converter
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {wktError && (
            <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {wktError}
            </div>
          )}
          <Textarea
            value={wktInput}
            onChange={(e) => setWktInput(e.target.value)}
            rows={4}
            className="font-mono text-xs"
            placeholder="POINT(-123.0877 44.9438)"
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleLoadWkt}>
              <Upload className="h-3.5 w-3.5" />
              Load WKT into Viewport
            </Button>
            <Button variant="outline" size="sm" onClick={handleExtractFromEditor}>
              GeoJSON → WKT
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
