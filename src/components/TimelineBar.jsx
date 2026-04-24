import { formatSimulationTimeLabel, toLocalDateTimeValue } from "../lib/astronomy";

const speedOptions = [
  { label: "Real time", value: 1 },
  { label: "1 hour/s", value: 3600 },
  { label: "1 day/s", value: 86400 },
  { label: "30 days/s", value: 2592000 },
  { label: "365 days/s", value: 31557600 },
];

const solarScaleOptions = [
  { label: "Readable", value: "readable" },
  { label: "Scientific AU", value: "scientific" },
  { label: "Local compact", value: "local" },
  { label: "Solar focus", value: "solar" },
];

const cosmicScaleOptions = [
  { label: "Compressed", value: "compressed" },
  { label: "Local group", value: "local" },
  { label: "Wide", value: "wide" },
];

const renderQualityOptions = [
  { label: "Performance", value: "performance" },
  { label: "Balanced", value: "balanced" },
  { label: "High", value: "high" },
];

const objectScaleOptions = [
  { label: "Readable", value: "readable" },
  { label: "Relative radius", value: "relative-radius" },
];

const sourceFilterOptions = [
  { label: "All sourced", value: "all" },
  { label: "Observed only", value: "observed" },
  { label: "Observed + catalog", value: "catalog" },
  { label: "Hide visualizations", value: "no-visualizations" },
];

function formatCompactTimeLabel(date) {
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function LayerToggle({ checked, label, onChange }) {
  return (
    <label className="layer-toggle">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export default function TimelineBar({
  compareLabel,
  contextNote,
  dataLabel,
  isOpen,
  isPlaying,
  layers,
  simulationTime,
  speed,
  viewLabel,
  yearOffset,
  recentEntries = [],
  tours = [],
  viewBookmarks = [],
  onDateTimeChange,
  onHistorySelect,
  onLayerChange,
  onNow,
  onOpenViewBookmark,
  onRemoveViewBookmark,
  onResetView,
  onSaveViewBookmark,
  onSpeedChange,
  onToggleOpen,
  onTogglePlaying,
  onTourSelect,
  onYearOffsetChange,
}) {
  return (
    <section className="settings-menu" aria-label="Settings and time controls">
      <div className="settings-anchor">
        <div className="settings-chip">
          <span className="eyebrow">Time</span>
          <strong>{formatCompactTimeLabel(simulationTime)}</strong>
        </div>
        <button type="button" className="settings-toggle" onClick={onToggleOpen} aria-expanded={isOpen}>
          {isOpen ? "Close" : "Settings"}
        </button>
      </div>

      {isOpen ? (
        <div className="settings-popover">
          <div className="section-heading compact">
            <span className="eyebrow">Time</span>
            <h2>{formatSimulationTimeLabel(simulationTime)}</h2>
          </div>

          <div className="settings-status-grid">
            <div className="detail-cell">
              <span>Playback</span>
              <strong>{isPlaying ? "Running" : "Paused"}</strong>
            </div>
            <div className="detail-cell">
              <span>View</span>
              <strong>{viewLabel}</strong>
            </div>
            <div className="detail-cell">
              <span>Data</span>
              <strong>{dataLabel}</strong>
            </div>
            <div className="detail-cell">
              <span>Compare</span>
              <strong>{compareLabel}</strong>
            </div>
          </div>

          <div className="button-row compact">
            <button type="button" className="ghost-button" onClick={onTogglePlaying}>
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button type="button" className="ghost-button" onClick={onNow}>
              Now
            </button>
            <button type="button" className="ghost-button" onClick={onResetView}>
              Reset view
            </button>
            <button type="button" className="ghost-button" onClick={onSaveViewBookmark}>
              Save view
            </button>
            <label className="inline-field">
              <span>Rate</span>
              <select value={speed} onChange={(event) => onSpeedChange(Number(event.target.value))}>
                {speedOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="settings-form-grid">
            <label className="stack-field">
              <span>Date and time</span>
              <input
                type="datetime-local"
                value={toLocalDateTimeValue(simulationTime)}
                onChange={(event) => onDateTimeChange(event.target.value)}
              />
            </label>
            <label className="stack-field">
              <span>Epoch scrubber</span>
              <input
                type="range"
                min="-200"
                max="200"
                step="1"
                value={Math.max(-200, Math.min(200, Math.round(yearOffset)))}
                onChange={(event) => onYearOffsetChange(Number(event.target.value))}
              />
              <span className="timeline-meta">{Math.round(yearOffset)} years from today</span>
            </label>
          </div>

          <div className="settings-layer-grid" aria-label="Scene layers">
            <LayerToggle
              checked={layers.dataIntegrity}
              label="Data badges"
              onChange={(value) => onLayerChange("dataIntegrity", value)}
            />
            <LayerToggle
              checked={layers.galaxyModel}
              label="Galaxy model"
              onChange={(value) => onLayerChange("galaxyModel", value)}
            />
            <LayerToggle
              checked={layers.gaiaStars}
              label="Gaia stars"
              onChange={(value) => onLayerChange("gaiaStars", value)}
            />
            <LayerToggle
              checked={layers.namedMarkers}
              label="Named markers"
              onChange={(value) => onLayerChange("namedMarkers", value)}
            />
            <LayerToggle
              checked={layers.solarOrbits}
              label="Solar orbits"
              onChange={(value) => onLayerChange("solarOrbits", value)}
            />
            <LayerToggle
              checked={layers.openNgcGalaxies}
              label="Other galaxies"
              onChange={(value) => onLayerChange("openNgcGalaxies", value)}
            />
            <LayerToggle
              checked={layers.backgroundStars}
              label="Background stars"
              onChange={(value) => onLayerChange("backgroundStars", value)}
            />
            <LayerToggle
              checked={layers.coordinateGrid}
              label="Coordinate grid"
              onChange={(value) => onLayerChange("coordinateGrid", value)}
            />
            <LayerToggle
              checked={layers.diagnostics}
              label="Diagnostics"
              onChange={(value) => onLayerChange("diagnostics", value)}
            />
          </div>

          <div className="settings-form-grid compact-controls">
            <label className="stack-field">
              <span>Solar scale</span>
              <select
                aria-label="Solar scale"
                value={layers.orbitScale}
                onChange={(event) => onLayerChange("orbitScale", event.target.value)}
              >
                {solarScaleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="stack-field">
              <span>Galaxy scale</span>
              <select
                aria-label="Galaxy scale"
                value={layers.cosmicScale ?? "compressed"}
                onChange={(event) => onLayerChange("cosmicScale", event.target.value)}
              >
                {cosmicScaleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="stack-field">
              <span>Quality</span>
              <select
                aria-label="Render quality"
                value={layers.renderQuality ?? "balanced"}
                onChange={(event) => onLayerChange("renderQuality", event.target.value)}
              >
                {renderQualityOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="stack-field">
              <span>Object scale</span>
              <select
                aria-label="Object scale"
                value={layers.objectScale ?? "readable"}
                onChange={(event) => onLayerChange("objectScale", event.target.value)}
              >
                {objectScaleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="stack-field">
              <span>Sources</span>
              <select
                aria-label="Source confidence filter"
                value={layers.sourceFilter ?? "all"}
                onChange={(event) => onLayerChange("sourceFilter", event.target.value)}
              >
                {sourceFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {viewBookmarks.length > 0 ? (
            <div className="view-bookmark-list" aria-label="Camera bookmarks">
              <span className="eyebrow">Views</span>
              {viewBookmarks.slice(0, 5).map((bookmark) => (
                <div key={bookmark.id} className="view-bookmark-row">
                  <button type="button" className="bookmark-link" onClick={() => onOpenViewBookmark(bookmark)}>
                    {bookmark.name}
                  </button>
                  <button type="button" className="ghost-button" onClick={() => onRemoveViewBookmark(bookmark.id)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {tours.length > 0 ? (
            <div className="tour-list" aria-label="Guided tours">
              <span className="eyebrow">Guided tours</span>
              {tours.map((tour) => (
                <section key={tour.id} className="tour-row">
                  <strong>{tour.label}</strong>
                  <span>{tour.description}</span>
                  <div className="history-strip">
                    {(tour.objects ?? []).slice(0, 6).map((object) => (
                      <button key={`${tour.id}-${object.id}`} type="button" className="ghost-button" onClick={() => onTourSelect(tour.id, object.id)}>
                        {object.name}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : null}

          {recentEntries.length > 0 ? (
            <div className="history-strip" aria-label="Selection history">
              <span className="eyebrow">History</span>
              {recentEntries.slice(0, 5).map((entry) => (
                <button key={entry.id} type="button" className="ghost-button" onClick={() => onHistorySelect(entry)}>
                  {entry.name}
                </button>
              ))}
            </div>
          ) : null}

          {contextNote ? <p className="timeline-meta">{contextNote}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
