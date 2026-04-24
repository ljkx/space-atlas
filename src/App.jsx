import { Suspense, lazy, startTransition, useEffect, useMemo, useRef, useState } from "react";
import InfoDock from "./components/InfoDock";
import SceneBoundary from "./components/SceneBoundary";
import TimelineBar from "./components/TimelineBar";
import TopSearchBar from "./components/TopSearchBar";
import { catalogById, catalogEntries } from "./data/catalog";
import { createSolarSystemOrbitPaths, createSolarSystemSnapshot } from "./lib/astronomy";
import { buildCatalogGalaxyObject } from "./lib/extragalacticCatalog";
import { buildGaiaCatalogObject } from "./lib/gaiaCatalog";
import { buildGaiaFrame } from "./lib/gaia";
import { buildComparisonRows } from "./lib/measurements";
import { buildSourceQualityGrade } from "./lib/provenance";
import { searchCatalog } from "./lib/search";
import { buildGalaxyMarkerEntries } from "./lib/spatial";
import { readAtlasUrlState, writeAtlasUrlState } from "./lib/urlState";

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;
const DEFAULT_SELECTION_ID = "earth";
const DEFAULT_TIME_RATE = 1;
const DEFAULT_SCENE_LAYERS = {
  dataIntegrity: true,
  galaxyModel: true,
  gaiaStars: true,
  namedMarkers: true,
  solarOrbits: true,
  openNgcGalaxies: true,
  backgroundStars: true,
  coordinateGrid: false,
  diagnostics: false,
  orbitScale: "readable",
  cosmicScale: "compressed",
  objectScale: "readable",
  renderQuality: "balanced",
  sourceFilter: "all",
};
const BOOKMARKS_STORAGE_KEY = "space-atlas-bookmarks";
const LEGACY_BOOKMARKS_STORAGE_KEY = "milky-way-live-atlas-bookmarks";
const RECENTS_STORAGE_KEY = "space-atlas-recents";
const LEGACY_RECENTS_STORAGE_KEY = "milky-way-live-atlas-recents";
const VIEW_BOOKMARKS_STORAGE_KEY = "space-atlas-view-bookmarks";

const qualityProfiles = {
  performance: {
    galaxyDensity: 14000,
    openNgcLimit: 1800,
  },
  balanced: {
    galaxyDensity: 22000,
    openNgcLimit: 4200,
  },
  high: {
    galaxyDensity: 36000,
    openNgcLimit: Infinity,
  },
};

const guidedTours = [
  {
    id: "solar-system",
    label: "Solar System",
    description: "Live ephemeris-backed planets and major context objects.",
    objectIds: ["sun", "earth", "moon", "mars", "jupiter", "saturn", "neptune", "pluto"],
  },
  {
    id: "nearest-stars",
    label: "Nearest Stars",
    description: "Catalog-backed nearby stellar systems.",
    objectIds: ["proxima-centauri", "alpha-centauri-a", "barnards-star", "sirius-a", "vega"],
  },
  {
    id: "local-group",
    label: "Local Group",
    description: "Nearby galaxies with explicit source caveats.",
    objectIds: ["large-magellanic-cloud", "small-magellanic-cloud", "andromeda-galaxy", "triangulum-galaxy"],
  },
  {
    id: "galaxy-types",
    label: "Galaxy Types",
    description: "Spiral, irregular, and interacting galaxy examples.",
    objectIds: ["andromeda-galaxy", "large-magellanic-cloud", "triangulum-galaxy", "whirlpool-galaxy"],
  },
];

const GalaxyScene = lazy(() => import("./components/GalaxyScene"));
const ObjectScene = lazy(() => import("./components/ObjectScene"));

function readBookmarks() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_BOOKMARKS_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => catalogById[id]) : [];
  } catch {
    return [];
  }
}

function readRecentObjects() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(RECENTS_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_RECENTS_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => catalogById[id]) : [];
  } catch {
    return [];
  }
}

function readViewBookmarks() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(VIEW_BOOKMARKS_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function objectMatchesSourceFilter(object, filter) {
  if (filter === "all") {
    return true;
  }

  const grade = buildSourceQualityGrade(object);

  if (filter === "observed") {
    return grade.grade === "A";
  }

  if (filter === "catalog") {
    return grade.grade === "A" || grade.grade === "B";
  }

  if (filter === "no-visualizations") {
    return grade.grade === "A" || grade.grade === "B";
  }

  return true;
}

function createCameraCommand(type, payload = {}) {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    ...payload,
  };
}

function buildQuickAccess(bookmarkedEntries, recentEntries, selectedId) {
  const seen = new Set();

  return [...bookmarkedEntries, ...recentEntries]
    .filter(Boolean)
    .filter((entry) => {
      if (entry.id === selectedId || seen.has(entry.id)) {
        return false;
      }

      seen.add(entry.id);
      return true;
    })
    .slice(0, 8);
}

function SceneFallback({ label }) {
  return (
    <div className="scene-loading" role="status" aria-live="polite">
      <strong>{label}</strong>
      <span>Preparing interactive 3D view</span>
    </div>
  );
}

function DiagnosticsPanel({ diagnostics }) {
  return (
    <aside className="diagnostics-panel" aria-label="Rendering and data diagnostics">
      <span className="eyebrow">Diagnostics</span>
      <div>
        <span>Gaia</span>
        <strong>
          {diagnostics.gaiaDisplayed.toLocaleString()} / {diagnostics.gaiaLoaded.toLocaleString()}
        </strong>
      </div>
      <div>
        <span>OpenNGC</span>
        <strong>
          {diagnostics.openNgcDisplayed.toLocaleString()} / {diagnostics.openNgcLoaded.toLocaleString()}
        </strong>
      </div>
      <div>
        <span>Quality</span>
        <strong>{diagnostics.quality}</strong>
      </div>
      <div>
        <span>Source filter</span>
        <strong>{diagnostics.sourceFilter}</strong>
      </div>
      <div>
        <span>Zoom</span>
        <strong>{Number.isFinite(diagnostics.camera.zoom) ? diagnostics.camera.zoom.toFixed(2) : "n/a"}</strong>
      </div>
    </aside>
  );
}

export default function App() {
  const initialUrlState = useMemo(() => readAtlasUrlState(catalogById), []);

  const [cameraStats, setCameraStats] = useState({
    zoom: 1,
    modeLabel: "Initializing",
  });
  const [clock, setClock] = useState(new Date());
  const [simulationTime, setSimulationTime] = useState(
    () => initialUrlState.time ?? new Date(),
  );
  const [timeRate, setTimeRate] = useState(initialUrlState.speed ?? DEFAULT_TIME_RATE);
  const [isTimePlaying, setIsTimePlaying] = useState(initialUrlState.isPlaying ?? true);
  const [gaiaStars, setGaiaStars] = useState([]);
  const [gaiaLoadMessage, setGaiaLoadMessage] = useState("Loading Gaia DR3 neighborhood sample...");
  const [openNgcGalaxies, setOpenNgcGalaxies] = useState([]);
  const [openNgcLoadMessage, setOpenNgcLoadMessage] = useState("Loading OpenNGC extragalactic layer...");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialUrlState.selectedId ?? DEFAULT_SELECTION_ID);
  const [selectedGaiaObject, setSelectedGaiaObject] = useState(null);
  const [compareId, setCompareId] = useState(initialUrlState.compareId ?? null);
  const [viewMode, setViewMode] = useState(initialUrlState.viewMode ?? "galaxy");
  const [isInfoDockExpanded, setIsInfoDockExpanded] = useState(initialUrlState.isExpanded ?? false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMeasureMode, setIsMeasureMode] = useState(initialUrlState.isMeasureMode ?? false);
  const [sceneLayers, setSceneLayers] = useState(DEFAULT_SCENE_LAYERS);
  const [bookmarks, setBookmarks] = useState(readBookmarks);
  const [recentObjectIds, setRecentObjectIds] = useState(readRecentObjects);
  const [viewBookmarks, setViewBookmarks] = useState(readViewBookmarks);
  const [cameraCommand, setCameraCommand] = useState(null);
  const [shareStatus, setShareStatus] = useState("");
  const lastNavigationKeyRef = useRef(`${initialUrlState.selectedId ?? DEFAULT_SELECTION_ID}|${initialUrlState.viewMode ?? "galaxy"}|${initialUrlState.compareId ?? ""}`);
  const isApplyingPopStateRef = useRef(false);

  const selectedObject = selectedGaiaObject ?? catalogById[selectedId] ?? catalogById[DEFAULT_SELECTION_ID];
  const selectedCatalogObject = catalogById[selectedObject.id] ?? null;
  const compareObject = compareId ? catalogById[compareId] ?? null : null;
  const qualityProfile = qualityProfiles[sceneLayers.renderQuality] ?? qualityProfiles.balanced;
  const sourceFilteredCatalogEntries = useMemo(
    () => catalogEntries.filter((entry) => objectMatchesSourceFilter(entry, sceneLayers.sourceFilter)),
    [sceneLayers.sourceFilter],
  );
  const sourceFilteredCatalogIds = useMemo(
    () => new Set(sourceFilteredCatalogEntries.map((entry) => entry.id)),
    [sourceFilteredCatalogEntries],
  );
  const solarSnapshot = useMemo(
    () => createSolarSystemSnapshot(catalogEntries, simulationTime),
    [simulationTime],
  );
  const solarOrbitPaths = useMemo(
    () => createSolarSystemOrbitPaths(catalogEntries, simulationTime),
    [simulationTime],
  );
  const visibleSolarOrbitPaths = useMemo(
    () => solarOrbitPaths.filter((path) => sourceFilteredCatalogIds.has(path.id)),
    [solarOrbitPaths, sourceFilteredCatalogIds],
  );
  const liveMetrics = solarSnapshot[selectedObject.id] ?? null;
  const comparisonRows = useMemo(
    () => buildComparisonRows(selectedObject, compareObject, solarSnapshot),
    [compareObject, selectedObject, solarSnapshot],
  );
  const gaiaFrame = useMemo(
    () => buildGaiaFrame(gaiaStars, simulationTime, cameraStats.zoom),
    [gaiaStars, simulationTime, cameraStats.zoom],
  );
  const gaiaStatus = gaiaStars.length
    ? `Loaded ${gaiaStars.length.toLocaleString()} Gaia DR3 stars near the Sun. Displaying ${gaiaFrame.stars.length.toLocaleString()} at current detail. Reference epoch 2016.0, propagated ${gaiaFrame.yearsFromReference.toFixed(1)} years.`
    : gaiaLoadMessage;
  const visibleOpenNgcGalaxies = useMemo(
    () =>
      sceneLayers.sourceFilter === "observed" || sceneLayers.sourceFilter === "no-visualizations"
        ? []
        : openNgcGalaxies.slice(0, qualityProfile.openNgcLimit),
    [openNgcGalaxies, qualityProfile.openNgcLimit, sceneLayers.sourceFilter],
  );
  const extragalacticStatus = openNgcGalaxies.length
    ? `Loaded ${openNgcGalaxies.length.toLocaleString()} OpenNGC Hubble-flow galaxies. Displaying ${visibleOpenNgcGalaxies.length.toLocaleString()} at ${sceneLayers.renderQuality} quality.`
    : openNgcLoadMessage;
  const sceneContextNote =
    viewMode === "galaxy"
      ? "Gaia DR3 stars and OpenNGC galaxy markers are catalog data. The Milky Way disk and galaxy close-ups are labeled visualizations because we do not have direct 3D photographs of those structures."
      : "";
  const galaxyMarkers = useMemo(
    () => buildGalaxyMarkerEntries(sourceFilteredCatalogEntries, selectedCatalogObject?.id ?? selectedId),
    [sourceFilteredCatalogEntries, selectedCatalogObject?.id, selectedId],
  );
  const yearOffset = (simulationTime.getTime() - clock.getTime()) / YEAR_MS;
  const searchResults = useMemo(
    () => searchCatalog(sourceFilteredCatalogEntries, searchQuery, 12),
    [searchQuery, sourceFilteredCatalogEntries],
  );
  const bookmarkedEntries = useMemo(
    () => bookmarks.map((id) => catalogById[id]).filter(Boolean),
    [bookmarks],
  );
  const recentEntries = useMemo(
    () => recentObjectIds.map((id) => catalogById[id]).filter(Boolean),
    [recentObjectIds],
  );
  const quickAccessEntries = useMemo(
    () => buildQuickAccess(bookmarkedEntries, recentEntries, selectedCatalogObject?.id ?? selectedId),
    [bookmarkedEntries, recentEntries, selectedCatalogObject?.id, selectedId],
  );
  const isBookmarked = Boolean(selectedCatalogObject && bookmarks.includes(selectedCatalogObject.id));
  const notableGalaxies = useMemo(
    () => sourceFilteredCatalogEntries.filter((entry) => entry.category === "galaxy" && entry.extragalactic),
    [sourceFilteredCatalogEntries],
  );
  const measurementPair = isMeasureMode && compareObject && compareObject.id !== selectedObject.id
    ? { left: compareObject, right: selectedObject }
    : null;
  const sceneDataLabel = `${gaiaFrame.lodLabel}; ${visibleOpenNgcGalaxies.length.toLocaleString()} galaxies`;
  const diagnostics = useMemo(
    () => ({
      camera: cameraStats,
      gaiaDisplayed: gaiaFrame.stars.length,
      gaiaLoaded: gaiaStars.length,
      openNgcDisplayed: visibleOpenNgcGalaxies.length,
      openNgcLoaded: openNgcGalaxies.length,
      quality: sceneLayers.renderQuality,
      sourceFilter: sceneLayers.sourceFilter,
      viewMode,
    }),
    [
      cameraStats,
      gaiaFrame.stars.length,
      gaiaStars.length,
      openNgcGalaxies.length,
      sceneLayers.renderQuality,
      sceneLayers.sourceFilter,
      viewMode,
      visibleOpenNgcGalaxies.length,
    ],
  );
  const tourEntries = useMemo(
    () =>
      guidedTours.map((tour) => ({
        ...tour,
        objects: tour.objectIds.map((id) => catalogById[id]).filter(Boolean),
      })),
    [],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadOpenNgcGalaxies() {
      try {
        const response = await fetch("/data/openngc-galaxies.json");
        const payload = await response.json();

        if (ignore) {
          return;
        }

        startTransition(() => {
          setOpenNgcGalaxies(payload);
          setOpenNgcLoadMessage(`Loaded ${payload.length.toLocaleString()} OpenNGC Hubble-flow galaxies.`);
        });
      } catch {
        if (!ignore) {
          setOpenNgcLoadMessage("OpenNGC galaxy layer could not be loaded.");
        }
      }
    }

    loadOpenNgcGalaxies();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!isTimePlaying) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setSimulationTime((current) => new Date(current.getTime() + timeRate * 1000));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isTimePlaying, timeRate]);

  useEffect(() => {
    let ignore = false;

    async function loadGaiaStars() {
      try {
        const response = await fetch("/data/gaia-nearby.json");
        const payload = await response.json();

        if (ignore) {
          return;
        }

        startTransition(() => {
          setGaiaStars(payload);
          setGaiaLoadMessage(`Loaded ${payload.length.toLocaleString()} Gaia DR3 stars within about 100 parsecs.`);
        });
      } catch {
        if (!ignore) {
          setGaiaLoadMessage("Gaia DR3 sample could not be loaded.");
        }
      }
    }

    loadGaiaStars();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (viewMode === "inspect") {
      setIsInfoDockExpanded(true);
    }
  }, [viewMode]);

  useEffect(() => {
    window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    window.localStorage.setItem(RECENTS_STORAGE_KEY, JSON.stringify(recentObjectIds));
  }, [recentObjectIds]);

  useEffect(() => {
    window.localStorage.setItem(VIEW_BOOKMARKS_STORAGE_KEY, JSON.stringify(viewBookmarks));
  }, [viewBookmarks]);

  useEffect(() => {
    const navigationKey = `${selectedId}|${viewMode}|${compareId ?? ""}`;
    const mode =
      isApplyingPopStateRef.current || navigationKey === lastNavigationKeyRef.current ? "replace" : "push";

    if (isApplyingPopStateRef.current) {
      isApplyingPopStateRef.current = false;
    }

    writeAtlasUrlState({
      selectedId,
      compareId,
      viewMode,
      isMeasureMode,
      isExpanded: isInfoDockExpanded,
      isPlaying: isTimePlaying,
      speed: timeRate,
      simulationTime,
      mode,
    });
    lastNavigationKeyRef.current = navigationKey;
  }, [compareId, isInfoDockExpanded, isMeasureMode, isTimePlaying, selectedId, simulationTime, timeRate, viewMode]);

  useEffect(() => {
    if (!shareStatus) {
      return undefined;
    }

    const timer = window.setTimeout(() => setShareStatus(""), 2200);
    return () => window.clearTimeout(timer);
  }, [shareStatus]);

  useEffect(() => {
    let timeoutId;
    let idleId;

    const preloadScenes = () => {
      import("./components/GalaxyScene");
      import("./components/ObjectScene");
    };

    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(preloadScenes, { timeout: 1800 });
    } else {
      timeoutId = window.setTimeout(preloadScenes, 900);
    }

    return () => {
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }

      if (idleId && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const nextState = readAtlasUrlState(catalogById);
      const nextSelectedId = nextState.selectedId ?? DEFAULT_SELECTION_ID;
      const nextViewMode = nextState.viewMode ?? "galaxy";
      const nextCompareId = nextState.compareId ?? null;

      isApplyingPopStateRef.current = true;
      lastNavigationKeyRef.current = `${nextSelectedId}|${nextViewMode}|${nextCompareId ?? ""}`;

      setSelectedId(nextSelectedId);
      setSelectedGaiaObject(null);
      setCompareId(nextCompareId);
      setViewMode(nextViewMode);
      setIsMeasureMode(nextState.isMeasureMode ?? false);
      setIsInfoDockExpanded(nextState.isExpanded ?? nextViewMode === "inspect");
      setIsTimePlaying(nextState.isPlaying ?? true);
      setTimeRate(nextState.speed ?? DEFAULT_TIME_RATE);
      setSimulationTime(nextState.time ?? new Date());
      rememberRecentObject(nextSelectedId);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function rememberRecentObject(objectId) {
    setRecentObjectIds((current) => [objectId, ...current.filter((id) => id !== objectId)].slice(0, 10));
  }

  function handleSelectObject(object) {
    setSelectedGaiaObject(null);
    setSelectedId(object.id);
    rememberRecentObject(object.id);
  }

  function handleGoTo(object) {
    if (!catalogById[object.id] && object.category !== "gaia-star" && object.category !== "catalog-galaxy") {
      return;
    }

    if (object.category === "gaia-star" || object.category === "catalog-galaxy") {
      setSelectedGaiaObject(object);
      setViewMode("galaxy");
      setSearchQuery("");
      setIsInfoDockExpanded(true);
      return;
    }

    setSelectedGaiaObject(null);
    setSelectedId(object.id);
    setViewMode("inspect");
    setSearchQuery("");
    setIsInfoDockExpanded(true);
    rememberRecentObject(object.id);
  }

  function handleToggleBookmark() {
    if (!selectedCatalogObject) {
      return;
    }

    setBookmarks((current) =>
      current.includes(selectedCatalogObject.id)
        ? current.filter((id) => id !== selectedCatalogObject.id)
        : [selectedCatalogObject.id, ...current.filter((id) => id !== selectedCatalogObject.id)].slice(0, 10),
    );
  }

  function handleToggleCompare() {
    if (!selectedCatalogObject) {
      return;
    }

    setCompareId((current) => (current === selectedCatalogObject.id ? null : selectedCatalogObject.id));
    setIsMeasureMode(true);
  }

  function handleRemoveBookmark(id) {
    setBookmarks((current) => current.filter((entryId) => entryId !== id));
  }

  function handleClearCompare() {
    setCompareId(null);
  }

  function handleCopyLink() {
    if (!selectedCatalogObject) {
      setShareStatus("Catalog link unavailable");
      return;
    }

    if (!navigator.clipboard?.writeText) {
      setShareStatus("Clipboard unavailable");
      return;
    }

    navigator.clipboard
      .writeText(window.location.href)
      .then(() => setShareStatus("Link copied"))
      .catch(() => setShareStatus("Could not copy link"));
  }

  function handleNow() {
    setSimulationTime(new Date());
    setIsTimePlaying(true);
  }

  function handleDateTimeChange(value) {
    const nextDate = new Date(value);
    if (Number.isNaN(nextDate.getTime())) {
      return;
    }

    setSimulationTime(nextDate);
    setIsTimePlaying(false);
  }

  function handleYearOffsetChange(years) {
    setSimulationTime(new Date(Date.now() + years * YEAR_MS));
    setIsTimePlaying(false);
  }

  function handleLayerChange(key, value) {
    setSceneLayers((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function handleResetView() {
    setCameraCommand(createCameraCommand("reset"));
  }

  function handleSaveViewBookmark() {
    if (!cameraStats?.position) {
      setShareStatus("Move the scene once before saving a view.");
      return;
    }

    const bookmark = {
      id: `view-${Date.now()}`,
      name: `${selectedObject.name} view`,
      viewMode,
      objectId: selectedCatalogObject?.id ?? null,
      transientObject: selectedCatalogObject ? null : selectedObject,
      position: cameraStats.position,
      target: cameraStats.target ?? [0, 0, 0],
    };

    setViewBookmarks((current) => [bookmark, ...current.filter((entry) => entry.name !== bookmark.name)].slice(0, 8));
    setShareStatus("View saved");
  }

  function handleOpenViewBookmark(bookmark) {
    if (bookmark.objectId && catalogById[bookmark.objectId]) {
      setSelectedGaiaObject(null);
      setSelectedId(bookmark.objectId);
      rememberRecentObject(bookmark.objectId);
    } else if (bookmark.transientObject) {
      setSelectedGaiaObject(bookmark.transientObject);
    }

    setViewMode(bookmark.viewMode ?? "galaxy");
    setCameraCommand(
      createCameraCommand("bookmark", {
        position: bookmark.position,
        target: bookmark.target ?? [0, 0, 0],
      }),
    );
  }

  function handleRemoveViewBookmark(bookmarkId) {
    setViewBookmarks((current) => current.filter((entry) => entry.id !== bookmarkId));
  }

  function handleTourSelect(tourId, objectId) {
    const object = catalogById[objectId];
    if (!object) {
      return;
    }

    handleGoTo(object);
    setCameraCommand(createCameraCommand("reset"));
  }

  function handleSelectGaiaStar(star) {
    const gaiaObject = buildGaiaCatalogObject(star);
    setSelectedGaiaObject(gaiaObject);
    setViewMode("galaxy");
    setIsInfoDockExpanded(true);
  }

  function handleSelectOpenNgcGalaxy(galaxy) {
    const galaxyObject = buildCatalogGalaxyObject(galaxy);
    setSelectedGaiaObject(galaxyObject);
    setViewMode("galaxy");
    setIsInfoDockExpanded(true);
  }

  return (
    <div className="app-shell">
      <main className="viewport-wrap">
        <SceneBoundary resetKey={`${viewMode}-${selectedObject.id}`}>
          <Suspense fallback={<SceneFallback label={viewMode === "galaxy" ? "Loading galaxy view" : `Loading ${selectedObject.name}`} />}>
            {viewMode === "galaxy" ? (
              <GalaxyScene
                key="galaxy"
                catalogMarkers={galaxyMarkers}
                cameraCommand={cameraCommand}
                density={qualityProfile.galaxyDensity}
                depth={28}
                focusedObject={selectedObject}
                gaiaStars={gaiaFrame.stars}
                layers={sceneLayers}
                measurementPair={measurementPair}
                notableGalaxies={notableGalaxies}
                onCameraChange={setCameraStats}
                onOpenCatalogGalaxy={handleSelectOpenNgcGalaxy}
                onOpenGaiaStar={handleSelectGaiaStar}
                onOpenObject={(marker) => handleGoTo(catalogById[marker.id] ?? selectedObject)}
                onOpenSolarObject={(objectId) => handleGoTo(catalogById[objectId])}
                onOpenSun={() => handleGoTo(catalogById.sun)}
                openNgcGalaxies={visibleOpenNgcGalaxies}
                solarOrbitPaths={visibleSolarOrbitPaths}
                solarSnapshot={solarSnapshot}
              />
            ) : (
              <ObjectScene
                key={selectedObject.id}
                cameraCommand={cameraCommand}
                layers={sceneLayers}
                object={selectedObject}
                liveMetrics={liveMetrics}
                onCameraChange={setCameraStats}
              />
            )}
          </Suspense>
        </SceneBoundary>

        <TopSearchBar
          query={searchQuery}
          onQueryChange={setSearchQuery}
          quickAccess={quickAccessEntries}
          results={searchResults}
          selectedObject={selectedObject}
          onSelect={handleSelectObject}
          onGoTo={handleGoTo}
        />

        <TimelineBar
          compareLabel={compareObject ? compareObject.name : "None"}
          contextNote={sceneContextNote}
          dataLabel={sceneDataLabel}
          isOpen={isSettingsOpen}
          layers={sceneLayers}
          simulationTime={simulationTime}
          isPlaying={isTimePlaying}
          speed={timeRate}
          viewLabel={cameraStats.modeLabel}
          yearOffset={yearOffset}
          onNow={handleNow}
          onTogglePlaying={() => setIsTimePlaying((current) => !current)}
          onToggleOpen={() => setIsSettingsOpen((current) => !current)}
          onSpeedChange={setTimeRate}
          onDateTimeChange={handleDateTimeChange}
          onLayerChange={handleLayerChange}
          onYearOffsetChange={handleYearOffsetChange}
          recentEntries={recentEntries}
          tours={tourEntries}
          viewBookmarks={viewBookmarks}
          onHistorySelect={handleGoTo}
          onOpenViewBookmark={handleOpenViewBookmark}
          onRemoveViewBookmark={handleRemoveViewBookmark}
          onResetView={handleResetView}
          onSaveViewBookmark={handleSaveViewBookmark}
          onTourSelect={handleTourSelect}
        />

        {sceneLayers.diagnostics ? <DiagnosticsPanel diagnostics={diagnostics} /> : null}

        <InfoDock
          catalogEntries={catalogEntries}
          bookmarkedEntries={bookmarkedEntries}
          compareObject={compareObject}
          comparisonRows={comparisonRows}
          gaiaStatus={`${gaiaStatus} ${extragalacticStatus}`}
          isBookmarked={isBookmarked}
          isDataIntegrityMode={sceneLayers.dataIntegrity}
          isExpanded={isInfoDockExpanded}
          isMeasureMode={isMeasureMode}
          isTransientObject={!selectedCatalogObject}
          liveMetrics={liveMetrics}
          selectedObject={selectedObject}
          shareStatus={shareStatus}
          simulationTime={simulationTime}
          snapshot={solarSnapshot}
          viewMode={viewMode}
          onClearCompare={handleClearCompare}
          onCopyLink={handleCopyLink}
          onGoTo={handleGoTo}
          onJumpToCompare={() => compareObject && handleGoTo(compareObject)}
          onRemoveBookmark={handleRemoveBookmark}
          onReturnToGalaxy={() => setViewMode("galaxy")}
          onToggleBookmark={handleToggleBookmark}
          onToggleCompare={handleToggleCompare}
          onToggleExpanded={() => setIsInfoDockExpanded((current) => !current)}
          onToggleMeasureMode={() => setIsMeasureMode((current) => !current)}
        />
      </main>
    </div>
  );
}
