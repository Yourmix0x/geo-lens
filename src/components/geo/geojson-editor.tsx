"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { geoJsonToCsv } from "@/lib/geo-parsers";
import { SAMPLE_DATASETS } from "@/lib/sample-datasets";
import { GeoValidationResult } from "@/types/geo";

interface GeoJsonEditorProps {
  value: string;
  onChange: (next: string) => void;
  validation: GeoValidationResult;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function GeoJsonEditor({
  value,
  onChange,
  validation,
}: GeoJsonEditorProps) {
  const handleFormat = () => {
    try {
      const parsed = JSON.parse(value);
      onChange(JSON.stringify(parsed, null, 2));
      toast.success("Formatted GeoJSON");
    } catch {
      toast.error("Cannot format: invalid JSON syntax");
    }
  };

  const handleExportGeoJson = (minify: boolean) => {
    if (!validation.valid || !validation.parsed) {
      toast.error("Fix validation errors before exporting GeoJSON");
      return;
    }
    const output = minify
      ? JSON.stringify(validation.parsed)
      : JSON.stringify(validation.parsed, null, 2);
    const filename = minify ? "geo-lens-export.min.geojson" : "geo-lens-export.geojson";
    triggerDownload(filename, output, "application/geo+json");
    toast.success(`Exported ${filename}`);
  };

  const handleExportCsv = () => {
    if (!validation.valid || !validation.parsed) {
      toast.error("Fix validation errors before exporting CSV");
      return;
    }
    const csv = geoJsonToCsv(validation.parsed);
    triggerDownload("geo-lens-vertices.csv", csv, "text/csv;charset=utf-8");
    toast.success("Exported flattened vertices to geo-lens-vertices.csv");
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="space-y-3 border-b border-slate-800/80 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Code2 className="h-4 w-4 text-emerald-400" />
            GeoJSON Workbench Input
          </CardTitle>
          {validation.valid ? (
            <Badge variant="default" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Valid GeoJSON
            </Badge>
          ) : (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="h-3 w-3" />
              Invalid ({validation.errors.length})
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SAMPLE_DATASETS.map((ds) => (
            <Button
              key={ds.id}
              variant={ds.category === "invalid" ? "outline" : "secondary"}
              size="xs"
              onClick={() => {
                onChange(ds.raw);
                toast.info(`Loaded preset: ${ds.name}`);
              }}
              title={ds.description}
              className={
                ds.category === "invalid"
                  ? "border-amber-500/30 text-amber-300 hover:bg-amber-500/10"
                  : ""
              }
            >
              {ds.name}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="outline" size="xs" onClick={handleFormat}>
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            Format JSON
          </Button>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              onClick={() => handleExportGeoJson(false)}
              disabled={!validation.valid}
            >
              <Download className="h-3.5 w-3.5" />
              .geojson
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={() => handleExportGeoJson(true)}
              disabled={!validation.valid}
            >
              <Download className="h-3.5 w-3.5" />
              Minified
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={handleExportCsv}
              disabled={!validation.valid}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              .csv
            </Button>
          </div>
        </div>

        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className="min-h-[380px] flex-1 resize-y font-mono text-xs leading-relaxed"
          placeholder="Paste a GeoJSON FeatureCollection, Feature, or Geometry..."
        />

        {!validation.valid && (
          <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-rose-500/30 bg-rose-950/30 p-2.5 text-xs">
            {validation.errors.map((err, idx) => (
              <div key={idx} className="flex items-start gap-2 text-rose-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                <div>
                  <span className="font-mono font-semibold text-rose-300">
                    {err.line ? `Line ${err.line}` : err.path}:
                  </span>{" "}
                  <span>{err.message}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
