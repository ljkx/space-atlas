import { useEffect, useMemo, useState } from "react";
import { getManifestEntriesForObject } from "../data/dataManifest";
import { formatDistanceAu, formatDistanceKm, formatPhase } from "../lib/astronomy";
import { validateAgainstHorizons } from "../lib/horizons";
import { buildIntegrityBadges, buildSourceQualityGrade, buildSourceRows } from "../lib/provenance";
import SystemMiniMap from "./SystemMiniMap";

function buildLiveFacts(object, liveMetrics) {
  if (!liveMetrics) {
    return [];
  }

  return [
    ["Current heliocentric distance", formatDistanceAu(liveMetrics.heliocentricDistanceAu)],
    ["Current geocentric distance", formatDistanceAu(liveMetrics.geocentricDistanceAu)],
    ["Current geocentric distance", object.id === "moon" ? formatDistanceKm(liveMetrics.geocentricDistanceKm) : null],
    ["Current illumination", formatPhase(liveMetrics.illuminatedFraction)],
    ["Current ecliptic longitude", `${liveMetrics.eclipticLongitudeDeg.toFixed(1)} deg`],
    ["Visual magnitude", liveMetrics.visualMagnitude !== null ? liveMetrics.visualMagnitude.toFixed(2) : null],
  ].filter(([, value]) => value !== null && value !== undefined);
}

function ComparisonCard({ compareObject, comparisonRows, selectedObject }) {
  if (!compareObject) {
    return <p className="inline-status">Choose an object and press Compare to pin it for side-by-side measurements.</p>;
  }

  if (compareObject.id === selectedObject.id) {
    return <p className="inline-status">Compare target saved. Open a different object to see the table.</p>;
  }

  return (
    <div className="comparison-block">
      <div className="comparison-header">
        <span>Metric</span>
        <strong>{selectedObject.name}</strong>
        <strong>{compareObject.name}</strong>
        <span>Ratio</span>
      </div>
      {comparisonRows.map((row) => (
        <div key={`${row.label}-${compareObject.id}`} className="comparison-row">
          <span>{row.label}</span>
          <strong>{row.left}</strong>
          <strong>{row.right}</strong>
          <span>{row.delta ?? ""}</span>
        </div>
      ))}
    </div>
  );
}

function IntegrityBadges({ badges }) {
  if (!badges.length) {
    return null;
  }

  return (
    <div className="integrity-badge-row" aria-label="Data provenance">
      {badges.map((badge) => (
        <span key={badge.id} className={`integrity-badge integrity-badge-${badge.tone}`}>
          {badge.label}
        </span>
      ))}
    </div>
  );
}

function QualityGrade({ grade }) {
  return (
    <div className={`quality-grade quality-grade-${grade.tone}`}>
      <strong>{grade.grade}</strong>
      <span>{grade.label}</span>
    </div>
  );
}

function HorizonsValidationPanel({ liveMetrics, object, simulationTime }) {
  const [validation, setValidation] = useState({ status: "idle", message: "", result: null });

  useEffect(() => {
    setValidation({ status: "idle", message: "", result: null });
  }, [object.id]);

  if (!object.astronomyBody || !liveMetrics?.positionAu) {
    return null;
  }

  async function runValidation() {
    setValidation({ status: "loading", message: "Querying NASA/JPL Horizons...", result: null });

    try {
      const result = await validateAgainstHorizons(object, simulationTime, liveMetrics.positionAu);
      setValidation({ status: "success", message: "Horizons comparison complete.", result });
    } catch (error) {
      setValidation({
        status: "error",
        message: error instanceof Error ? error.message : "Horizons validation failed.",
        result: null,
      });
    }
  }

  return (
    <section className="source-row">
      <div>
        <span>JPL Horizons validation</span>
        <strong>On-demand vector check</strong>
      </div>
      <p className="inline-status">
        Compares the local Astronomy Engine heliocentric ecliptic vector with a NASA/JPL Horizons vector for the same day.
      </p>
      <div className="button-row compact">
        <button type="button" className="ghost-button" onClick={runValidation} disabled={validation.status === "loading"}>
          {validation.status === "loading" ? "Checking..." : "Validate"}
        </button>
        {validation.result?.url ? (
          <a className="pill-link" href={validation.result.url} target="_blank" rel="noreferrer">
            Query
          </a>
        ) : null}
      </div>
      {validation.message ? <p className="inline-status">{validation.message}</p> : null}
      {validation.result?.comparison ? (
        <div className="detail-grid detail-grid-compact">
          <div className="detail-cell">
            <span>Delta</span>
            <strong>{validation.result.comparison.deltaAu.toExponential(3)} AU</strong>
          </div>
          <div className="detail-cell">
            <span>Delta</span>
            <strong>{Math.round(validation.result.comparison.deltaKm).toLocaleString()} km</strong>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function SourceDrawer({ badges, liveMetrics, manifestEntries, qualityGrade, rows, selectedObject, simulationTime }) {
  return (
    <div className="source-drawer">
      <QualityGrade grade={qualityGrade} />
      <p className="inline-status">{qualityGrade.description}</p>
      <IntegrityBadges badges={badges} />
      <HorizonsValidationPanel liveMetrics={liveMetrics} object={selectedObject} simulationTime={simulationTime} />
      {rows.map((row) => (
        <section key={row.label} className="source-row">
          <div>
            <span>{row.label}</span>
            <strong>{row.value}</strong>
          </div>
          {row.note ? <p className="inline-status">{row.note}</p> : null}
          {row.links.length > 0 ? (
            <div className="source-row-links">
              {row.links.map((source) => (
                <a key={`${row.label}-${source.url}`} href={source.url} target="_blank" rel="noreferrer">
                  {source.label}
                </a>
              ))}
            </div>
          ) : null}
        </section>
      ))}
      <section className="source-row">
        <div>
          <span>Data manifest</span>
          <strong>{manifestEntries.length} relevant source groups</strong>
        </div>
        <div className="manifest-list">
          {manifestEntries.map((entry) => (
            <a key={entry.id} href={entry.url} target={entry.url.startsWith("/") ? undefined : "_blank"} rel="noreferrer">
              <strong>{entry.label}</strong>
              <span>{entry.category}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

function buildRenderMeta(object) {
  if (object.render?.renderSourceLabel || object.render?.renderSourceNote) {
    return {
      label: object.render.renderSourceLabel ?? "Scientific visualization",
      note: object.render.renderSourceNote ?? "",
    };
  }

  if (object.category === "exoplanet") {
    return {
      label: "Appearance unresolved",
      note: "No direct image of this exoplanet exists. The inspect view avoids guessing a visible surface.",
    };
  }

  if (object.kind === "star") {
    return {
      label: "Spectral visualization",
      note: "Nearby stars are positioned from source catalogs, but their inspect surfaces are spectral visualizations rather than direct photographs.",
    };
  }

  if (object.render?.family === "cluster") {
    return {
      label: "Cluster visualization",
      note: "The cluster view is a density rendering based on cataloged object type and position, not a resolved image of every member star.",
    };
  }

  if (object.render?.family === "nebula") {
    return {
      label: "Nebula visualization",
      note: "Nebulae are observed from one line of sight, so the inspect view is a representative 3D gas rendering rather than a directly mapped volume.",
    };
  }

  if (object.render?.family === "black-hole") {
    return {
      label: "Scientific visualization",
      note: "The black hole view is a scientific visualization based on measured type and location, not a direct optical portrait.",
    };
  }

  return null;
}

function renderTabContent({
  activeTab,
  bookmarkedEntries,
  catalogEntries,
  compareObject,
  comparisonRows,
  gaiaStatus,
  liveFacts,
  notes,
  selectedObject,
  sourceRows,
  snapshot,
  extraFacts,
  integrityBadges,
  renderMeta,
  liveMetrics,
  manifestEntries,
  qualityGrade,
  simulationTime,
  onClearCompare,
  onGoTo,
  onJumpToCompare,
  onRemoveBookmark,
}) {
  if (activeTab === "live") {
    return liveFacts.length > 0 ? (
      <div className="detail-grid detail-grid-compact">
        {liveFacts.map(([label, value]) => (
          <div key={`${selectedObject.id}-live-${label}`} className="detail-cell">
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    ) : (
      <p className="inline-status">Live positional metrics are only available for supported solar-system bodies.</p>
    );
  }

  if (activeTab === "system") {
    return selectedObject.category === "solar-system" ? (
      <SystemMiniMap entries={catalogEntries} snapshot={snapshot} selectedObject={selectedObject} />
    ) : (
      <p className="inline-status">A system map is only available for solar-system objects in the current model.</p>
    );
  }

  if (activeTab === "compare") {
    return (
      <>
        <ComparisonCard compareObject={compareObject} comparisonRows={comparisonRows} selectedObject={selectedObject} />
        {compareObject ? (
          <div className="button-row compact">
            <button type="button" className="ghost-button" onClick={onJumpToCompare}>
              Open {compareObject.name}
            </button>
            <button type="button" className="ghost-button" onClick={onClearCompare}>
              Clear compare
            </button>
          </div>
        ) : null}
      </>
    );
  }

  if (activeTab === "saved") {
    return bookmarkedEntries.length > 0 ? (
      <div className="bookmark-list">
        {bookmarkedEntries.map((entry) => (
          <div key={entry.id} className="bookmark-row">
            <button type="button" className="bookmark-link" onClick={() => onGoTo(entry)}>
              {entry.name}
            </button>
            <button type="button" className="ghost-button" onClick={() => onRemoveBookmark(entry.id)}>
              Remove
            </button>
          </div>
        ))}
      </div>
    ) : (
      <p className="inline-status">Bookmarks stay here for quick return navigation.</p>
    );
  }

  if (activeTab === "sources") {
    return (
      <SourceDrawer
        badges={integrityBadges}
        liveMetrics={liveMetrics}
        manifestEntries={manifestEntries}
        qualityGrade={qualityGrade}
        rows={sourceRows}
        selectedObject={selectedObject}
        simulationTime={simulationTime}
      />
    );
  }

  return (
    <div className="tab-overview">
      {renderMeta ? (
        <div className="detail-cell">
          <span>Rendering</span>
          <strong>{renderMeta.label}</strong>
          {renderMeta.note ? <p className="inline-status">{renderMeta.note}</p> : null}
        </div>
      ) : null}
      {extraFacts.length > 0 ? (
        <div className="detail-grid detail-grid-compact">
          {extraFacts.map(([label, value]) => (
            <div key={`${selectedObject.id}-detail-${label}`} className="detail-cell">
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      ) : null}
      <ul className="feature-list compact compact-list">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <p className="inline-status">{gaiaStatus}</p>
    </div>
  );
}

export default function InfoDock({
  catalogEntries,
  bookmarkedEntries,
  compareObject,
  comparisonRows,
  gaiaStatus,
  isBookmarked,
  isDataIntegrityMode,
  isExpanded,
  isMeasureMode,
  isTransientObject,
  liveMetrics,
  selectedObject,
  shareStatus,
  simulationTime,
  snapshot,
  viewMode,
  onClearCompare,
  onCopyLink,
  onGoTo,
  onJumpToCompare,
  onRemoveBookmark,
  onReturnToGalaxy,
  onToggleBookmark,
  onToggleCompare,
  onToggleExpanded,
  onToggleMeasureMode,
}) {
  const liveFacts = buildLiveFacts(selectedObject, liveMetrics);
  const renderMeta = buildRenderMeta(selectedObject);
  const integrityBadges = useMemo(() => buildIntegrityBadges(selectedObject), [selectedObject]);
  const qualityGrade = useMemo(() => buildSourceQualityGrade(selectedObject), [selectedObject]);
  const manifestEntries = useMemo(() => getManifestEntriesForObject(selectedObject), [selectedObject]);
  const sourceRows = useMemo(
    () => buildSourceRows(selectedObject, simulationTime),
    [selectedObject, simulationTime],
  );
  const summaryFacts = selectedObject.facts.slice(0, 4);
  const extraFacts = selectedObject.facts.slice(4);
  const breadcrumb = selectedObject.category === "catalog-galaxy"
    ? "Space / OpenNGC / catalog galaxy"
    : selectedObject.category === "gaia-star"
      ? "Space / Milky Way / Gaia DR3"
      : `Space / ${selectedObject.system} / ${selectedObject.kind.replace("-", " ")}`;
  const tabs = useMemo(() => {
    const nextTabs = [{ id: "overview", label: "Overview" }];

    if (liveFacts.length > 0) {
      nextTabs.push({ id: "live", label: "Live" });
    }

    if (selectedObject.category === "solar-system") {
      nextTabs.push({ id: "system", label: "System" });
    }

    if (isMeasureMode) {
      nextTabs.push({ id: "compare", label: "Compare" });
    }

    nextTabs.push({ id: "saved", label: "Saved" });
    nextTabs.push({ id: "sources", label: "Sources" });
    return nextTabs;
  }, [isMeasureMode, liveFacts.length, selectedObject.category]);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    setActiveTab("overview");
  }, [selectedObject.id]);

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === activeTab)) {
      setActiveTab("overview");
    }
  }, [activeTab, tabs]);

  return (
    <aside className={`info-dock ${isExpanded ? "is-expanded" : "is-collapsed"}`}>
      <div className="dock-card dock-card-inspector">
        <div className="dock-header dock-header-compact">
          <div className="dock-title-group">
            <span className="eyebrow">{selectedObject.system}</span>
            <span className="breadcrumb">{breadcrumb}</span>
            <h1>{selectedObject.name}</h1>
          </div>
          <button type="button" className="ghost-button dock-toggle" onClick={onToggleExpanded}>
            {isExpanded ? "Less" : "More"}
          </button>
        </div>

        <p className="lede lede-compact">{selectedObject.description}</p>
        <QualityGrade grade={qualityGrade} />
        {renderMeta ? <p className="inline-status">Render: {renderMeta.label}</p> : null}
        {isDataIntegrityMode ? <IntegrityBadges badges={integrityBadges} /> : null}

        <div className="status-pills" aria-label="Object summary">
          <span className="status-pill">{selectedObject.kind.replace("-", " ")}</span>
          <span className="status-pill">{selectedObject.category.replace("-", " ")}</span>
          <span className="status-pill">{viewMode === "inspect" ? "Inspect" : "Galaxy"}</span>
        </div>

        <div className="detail-grid detail-grid-compact">
          {summaryFacts.map(([label, value]) => (
            <div key={`${selectedObject.id}-summary-${label}`} className="detail-cell">
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <div className="button-row compact">
          {viewMode === "inspect" ? (
            <button type="button" onClick={onReturnToGalaxy}>
              Galaxy
            </button>
          ) : isTransientObject ? null : (
            <button type="button" onClick={() => onGoTo(selectedObject)}>
              Open
            </button>
          )}
          {!isTransientObject ? (
            <>
              <button type="button" className="ghost-button" onClick={onToggleBookmark}>
                {isBookmarked ? "Unsave" : "Save"}
              </button>
              <button type="button" className="ghost-button" onClick={onToggleCompare}>
                {compareObject?.id === selectedObject.id ? "Unpin" : "Compare"}
              </button>
              <button type="button" className="ghost-button" onClick={onCopyLink}>
                Link
              </button>
              <button type="button" className="ghost-button" onClick={onToggleMeasureMode}>
                {isMeasureMode ? "Measure off" : "Measure"}
              </button>
            </>
          ) : null}
        </div>

        {shareStatus ? <p className="inline-status">{shareStatus}</p> : null}

        {isExpanded ? (
          <>
            <div className="tab-row" role="tablist" aria-label="Inspector sections">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  className={`tab-button ${activeTab === tab.id ? "is-active" : ""}`}
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="tab-panel">
              {renderTabContent({
                activeTab,
                bookmarkedEntries,
                catalogEntries,
                compareObject,
                comparisonRows,
                gaiaStatus,
                liveFacts,
                notes: selectedObject.notes,
                selectedObject,
                sourceRows,
                snapshot,
                extraFacts,
                integrityBadges,
                liveMetrics,
                manifestEntries,
                qualityGrade,
                renderMeta,
                simulationTime,
                onClearCompare,
                onGoTo,
                onJumpToCompare,
                onRemoveBookmark,
              })}
            </div>
          </>
        ) : null}
      </div>
    </aside>
  );
}
