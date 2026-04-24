function formatKilometers(value) {
  if (!Number.isFinite(value)) {
    return "Unknown";
  }

  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2)} billion km`;
  }

  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)} million km`;
  }

  return `${Math.round(value).toLocaleString()} km`;
}

function formatAstronomicalUnits(value) {
  if (!Number.isFinite(value)) {
    return "Unknown";
  }

  return `${value.toFixed(value < 10 ? 3 : 2)} AU`;
}

function formatDays(value) {
  if (!Number.isFinite(value)) {
    return "Unknown";
  }

  if (Math.abs(value) >= 365.25) {
    return `${(value / 365.25).toFixed(2)} years`;
  }

  return `${Math.abs(value).toFixed(Math.abs(value) < 10 ? 3 : 2)} days`;
}

function formatLightYears(value) {
  if (!Number.isFinite(value)) {
    return "Unknown";
  }

  return `${value.toFixed(value < 10 ? 3 : 1)} ly`;
}

function formatRatio(left, right) {
  if (!Number.isFinite(left) || !Number.isFinite(right) || right === 0) {
    return "Unknown";
  }

  return `${(left / right).toFixed(2)}x`;
}

function currentSeparation(snapshot, leftId, rightId) {
  const left = snapshot[leftId];
  const right = snapshot[rightId];

  if (!left?.positionAu || !right?.positionAu) {
    return null;
  }

  const dx = left.positionAu.x - right.positionAu.x;
  const dy = left.positionAu.y - right.positionAu.y;
  const dz = left.positionAu.z - right.positionAu.z;
  return Math.hypot(dx, dy, dz);
}

export function buildComparisonRows(selectedObject, compareObject, snapshot) {
  if (!compareObject) {
    return [];
  }

  const leftDiameter = selectedObject.stats?.diameterKm;
  const rightDiameter = compareObject.stats?.diameterKm;
  const leftOrbit = selectedObject.stats?.orbitalPeriodDays;
  const rightOrbit = compareObject.stats?.orbitalPeriodDays;
  const leftDistance = selectedObject.stats?.meanDistanceAu;
  const rightDistance = compareObject.stats?.meanDistanceAu;
  const leftLightYears = selectedObject.stats?.distanceLightYears;
  const rightLightYears = compareObject.stats?.distanceLightYears;
  const separationAu = currentSeparation(snapshot, selectedObject.id, compareObject.id);

  return [
    {
      label: "Diameter",
      left: formatKilometers(leftDiameter),
      right: formatKilometers(rightDiameter),
      delta: formatRatio(leftDiameter, rightDiameter),
    },
    {
      label: "Orbital period",
      left: formatDays(leftOrbit),
      right: formatDays(rightOrbit),
      delta: formatRatio(Math.abs(leftOrbit), Math.abs(rightOrbit)),
    },
    {
      label: "Mean solar distance",
      left: formatAstronomicalUnits(leftDistance),
      right: formatAstronomicalUnits(rightDistance),
      delta: formatRatio(leftDistance, rightDistance),
    },
    {
      label: "Distance from Sun or host",
      left: formatLightYears(leftLightYears),
      right: formatLightYears(rightLightYears),
      delta: formatRatio(leftLightYears, rightLightYears),
    },
    {
      label: "Current separation",
      left: separationAu !== null ? formatAstronomicalUnits(separationAu) : "Only available for live solar-system bodies",
      right: "Live snapshot",
      delta: null,
    },
  ].filter((row) => row.left !== "Unknown" || row.right !== "Unknown");
}
