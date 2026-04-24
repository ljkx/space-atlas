export function readAtlasUrlState(catalogById) {
  if (typeof window === "undefined") {
    return {};
  }

  const params = new URLSearchParams(window.location.search);
  const selectedId = params.get("object");
  const compareId = params.get("compare");
  const time = params.get("time");
  const speed = Number(params.get("speed"));
  const viewMode = params.get("view");

  const parsedTime = time ? new Date(time) : undefined;

  return {
    selectedId: selectedId && catalogById[selectedId] ? selectedId : undefined,
    compareId: compareId && catalogById[compareId] ? compareId : undefined,
    viewMode: viewMode === "inspect" || viewMode === "galaxy" ? viewMode : undefined,
    isMeasureMode: params.get("measure") === "1",
    isExpanded: params.get("panel") === "1",
    isPlaying: params.get("play") === "1",
    speed: Number.isFinite(speed) && speed > 0 ? speed : undefined,
    time: parsedTime instanceof Date && !Number.isNaN(parsedTime.getTime()) ? parsedTime : undefined,
  };
}

export function buildAtlasUrlState({
  selectedId,
  compareId,
  viewMode,
  isMeasureMode,
  isExpanded,
  isPlaying,
  speed,
  simulationTime,
}) {
  const params = new URLSearchParams();
  params.set("object", selectedId);
  params.set("view", viewMode);

  if (compareId) {
    params.set("compare", compareId);
  }

  if (isMeasureMode) {
    params.set("measure", "1");
  }

  if (isExpanded) {
    params.set("panel", "1");
  }

  if (isPlaying) {
    params.set("play", "1");
  }

  if (Number.isFinite(speed) && speed > 0) {
    params.set("speed", String(speed));
  }

  if (simulationTime instanceof Date && !Number.isNaN(simulationTime.getTime())) {
    params.set("time", simulationTime.toISOString());
  }

  return `${window.location.pathname}?${params.toString()}`;
}

export function writeAtlasUrlState({
  selectedId,
  compareId,
  viewMode,
  isMeasureMode,
  isExpanded,
  isPlaying,
  speed,
  simulationTime,
  mode = "replace",
}) {
  if (typeof window === "undefined") {
    return;
  }

  const nextUrl = buildAtlasUrlState({
    selectedId,
    compareId,
    viewMode,
    isMeasureMode,
    isExpanded,
    isPlaying,
    speed,
    simulationTime,
  });

  if (mode === "push") {
    window.history.pushState(null, "", nextUrl);
    return;
  }

  window.history.replaceState(null, "", nextUrl);
}
