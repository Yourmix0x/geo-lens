"use client";

import * as React from "react";
import {
  ArrowRightLeft,
  BarChart3,
  BookmarkPlus,
  Compass,
  Eye,
  FolderOpen,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { CoordConverter } from "@/components/geo/coord-converter";
import { GeoJsonEditor } from "@/components/geo/geojson-editor";
import { SpatialMetricsPanel } from "@/components/geo/spatial-metrics";
import { VectorViewport } from "@/components/geo/vector-viewport";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { computeSpatialMetrics } from "@/lib/geo-math";
import { validateGeoJSON } from "@/lib/geo-validation";
import { SAMPLE_DATASETS } from "@/lib/sample-datasets";
import { GeoFeatureCollection, SavedWorkspace } from "@/types/geo";

const STORAGE_KEY = "geo-lens.workspaces.v1";
const ACTIVE_KEY = "geo-lens.active-raw.v1";
const STORAGE_EVENT = "geo-lens:storage";
const EMPTY_WORKSPACES: SavedWorkspace[] = [];

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

export default function HomePage() {
  const defaultRaw = SAMPLE_DATASETS[0].raw;
  const [activeTab, setActiveTab] = React.useState<string>("viewport");
  const [snapshotName, setSnapshotName] = React.useState<string>("");

  const workspacesRaw = React.useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return localStorage.getItem(STORAGE_KEY) ?? "[]";
      } catch {
        return "[]";
      }
    },
    () => "[]"
  );

  const workspaces = React.useMemo<SavedWorkspace[]>(() => {
    try {
      return workspacesRaw === "[]"
        ? EMPTY_WORKSPACES
        : (JSON.parse(workspacesRaw) as SavedWorkspace[]);
    } catch {
      return EMPTY_WORKSPACES;
    }
  }, [workspacesRaw]);

  const rawGeoJson = React.useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return localStorage.getItem(ACTIVE_KEY) ?? defaultRaw;
      } catch {
        return defaultRaw;
      }
    },
    () => defaultRaw
  );

  const setRawGeoJson = React.useCallback((next: string) => {
    try {
      localStorage.setItem(ACTIVE_KEY, next);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const validation = React.useMemo(
    () => validateGeoJSON(rawGeoJson),
    [rawGeoJson]
  );

  const metrics = React.useMemo(
    () => computeSpatialMetrics(validation.parsed),
    [validation.parsed]
  );

  const persistWorkspaces = (next: SavedWorkspace[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      toast.error("Failed to save to localStorage");
    }
  };

  const handleSaveSnapshot = () => {
    const trimmed = snapshotName.trim();
    if (!trimmed) {
      toast.error("Enter a workspace snapshot name");
      return;
    }
    const entry: SavedWorkspace = {
      id: `${Date.now()}`,
      name: trimmed,
      updatedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      raw: rawGeoJson,
    };
    const next = [entry, ...workspaces.filter((w) => w.name !== trimmed)];
    persistWorkspaces(next);
    setSnapshotName("");
    toast.success(`Saved snapshot "${trimmed}"`);
  };

  const handleLoadSnapshot = (ws: SavedWorkspace) => {
    setRawGeoJson(ws.raw);
    toast.info(`Loaded snapshot "${ws.name}"`);
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = workspaces.filter((w) => w.id !== id);
    persistWorkspaces(next);
    toast.success("Removed saved snapshot");
  };

  const handleResetDefault = () => {
    setRawGeoJson(defaultRaw);
    toast.info("Reset workbench to default parcel dataset");
  };

  const handleLoadFromWkt = (fc: GeoFeatureCollection) => {
    setRawGeoJson(JSON.stringify(fc, null, 2));
    setActiveTab("viewport");
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-slate-100">
                  geo-lens
                </h1>
                <Badge variant="outline" className="gap-1 border-emerald-500/30 text-[11px] text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  100% Offline • Client-Side
                </Badge>
              </div>
              <p className="text-xs text-slate-400">
                Deterministic GeoJSON inspector, geodesic metrics, SVG viewport & coordinate workbench
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              placeholder="Snapshot name..."
              className="h-8 w-40 text-xs"
            />
            <Button size="xs" onClick={handleSaveSnapshot}>
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save
            </Button>
            <Button variant="outline" size="xs" onClick={handleResetDefault}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </div>

        {workspaces.length > 0 && (
          <div className="border-t border-slate-800/60 bg-slate-900/50">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2 sm:px-6">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <FolderOpen className="h-3.5 w-3.5 text-emerald-400" />
                Saved Workspaces:
              </span>
              {workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className="inline-flex items-center overflow-hidden rounded-md border border-slate-800 bg-slate-900 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadSnapshot(ws)}
                    className="px-2.5 py-1 text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    {ws.name}{" "}
                    <span className="text-[10px] text-slate-500">
                      ({ws.updatedAt})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSnapshot(ws.id)}
                    className="border-l border-slate-800 px-1.5 py-1 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                    title="Delete snapshot"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 p-4 sm:p-6 lg:grid-cols-12">
        <section className="lg:col-span-5">
          <GeoJsonEditor
            value={rawGeoJson}
            onChange={setRawGeoJson}
            validation={validation}
          />
        </section>

        <section className="lg:col-span-7">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-fit">
                <TabsTrigger value="viewport">
                  <Eye className="h-3.5 w-3.5" />
                  Viewport
                </TabsTrigger>
                <TabsTrigger value="metrics">
                  <BarChart3 className="h-3.5 w-3.5" />
                  Spatial Metrics
                </TabsTrigger>
                <TabsTrigger value="converter">
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  Coord & WKT
                </TabsTrigger>
              </TabsList>

              <TabsContent value="viewport">
                <VectorViewport
                  geojson={validation.parsed}
                  bbox={metrics.bbox}
                />
              </TabsContent>

              <TabsContent value="metrics">
                <SpatialMetricsPanel
                  metrics={metrics}
                  isValid={validation.valid}
                />
              </TabsContent>

              <TabsContent value="converter">
                <CoordConverter
                  geojson={validation.parsed}
                  onLoadGeoJson={handleLoadFromWkt}
                />
              </TabsContent>
            </Tabs>
          </div>
        </section>
      </main>
    </div>
  );
}
