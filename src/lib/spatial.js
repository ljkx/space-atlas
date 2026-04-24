const LIGHT_YEARS_PER_PARSEC = 3.26156;
const LOCAL_MARKER_LIMIT_LIGHT_YEARS = 600;

export function lightYearsToParsecs(value) {
  return value / LIGHT_YEARS_PER_PARSEC;
}

export function galacticToScenePosition({ galacticLongitudeDeg, galacticLatitudeDeg }, distanceParsecs) {
  const longitude = (galacticLongitudeDeg * Math.PI) / 180;
  const latitude = (galacticLatitudeDeg * Math.PI) / 180;
  const gx = Math.cos(latitude) * Math.cos(longitude) * distanceParsecs;
  const gy = Math.cos(latitude) * Math.sin(longitude) * distanceParsecs;
  const gz = Math.sin(latitude) * distanceParsecs;

  return {
    x: gx,
    y: gz,
    z: gy,
  };
}

export function buildGalaxyMarkerEntries(entries, selectedId) {
  return entries
    .filter((entry) => entry.id !== selectedId)
    .filter((entry) => entry.spatial && Number.isFinite(entry.stats?.distanceLightYears))
    .filter((entry) => entry.stats.distanceLightYears <= LOCAL_MARKER_LIMIT_LIGHT_YEARS)
    .map((entry) => {
      const distanceParsecs = lightYearsToParsecs(entry.stats.distanceLightYears);
      return {
        id: entry.id,
        name: entry.name,
        kind: entry.kind,
        category: entry.category,
        scenePosition: galacticToScenePosition(entry.spatial, distanceParsecs),
        distanceLightYears: entry.stats.distanceLightYears,
      };
    })
    .sort((left, right) => left.distanceLightYears - right.distanceLightYears);
}
