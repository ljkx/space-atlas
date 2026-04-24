import {
  AstroTime,
  Body,
  HelioVector,
  Illumination,
  KM_PER_AU,
  RotateVector,
  Rotation_EQJ_ECL,
} from "astronomy-engine";

const rotationEqjToEcl = Rotation_EQJ_ECL();

const astronomyBodyMap = {
  sun: Body.Sun,
  mercury: Body.Mercury,
  venus: Body.Venus,
  earth: Body.Earth,
  moon: Body.Moon,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
  pluto: Body.Pluto,
};

const ORBIT_SAMPLE_COUNT = 160;

function normalizeVector(vector) {
  const length = Math.hypot(vector.x, vector.y, vector.z) || 1;
  return {
    x: vector.x / length,
    y: vector.y / length,
    z: vector.z / length,
  };
}

function eqjToEcliptic(vector) {
  return RotateVector(rotationEqjToEcl, vector);
}

function vectorLength(vector) {
  return Math.hypot(vector.x, vector.y, vector.z);
}

function vectorSubtract(left, right) {
  return {
    x: left.x - right.x,
    y: left.y - right.y,
    z: left.z - right.z,
  };
}

function longitudeDegrees(vector) {
  return ((Math.atan2(vector.y, vector.x) * 180) / Math.PI + 360) % 360;
}

function safeIllumination(body, time) {
  if (body === Body.Earth) {
    return null;
  }

  try {
    return Illumination(body, time);
  } catch {
    return null;
  }
}

export function createSolarSystemSnapshot(entries, date = new Date()) {
  const time = new AstroTime(date);
  const earthEqj = HelioVector(Body.Earth, time);
  const earthEcl = eqjToEcliptic(earthEqj);

  return Object.fromEntries(
    entries
      .filter((entry) => entry.astronomyBody)
      .map((entry) => {
        const body = astronomyBodyMap[entry.id];
        const eqj = HelioVector(body, time);
        const ecl = eqjToEcliptic(eqj);
        const illumination = safeIllumination(body, time);
        const observerVector =
          body === Body.Sun
            ? { x: 1, y: 0.15, z: 1 }
            : body === Body.Earth
              ? { x: -1, y: 0.18, z: 0.9 }
              : vectorSubtract(earthEcl, ecl);
        const sunVector = body === Body.Sun ? { x: 1, y: 0, z: 0.2 } : { x: -ecl.x, y: -ecl.y, z: -ecl.z };

        return [
          entry.id,
          {
            time,
            body,
            positionAu: ecl,
            heliocentricDistanceAu: vectorLength(ecl),
            geocentricDistanceAu: illumination?.geo_dist ?? (entry.id === "earth" ? 0 : null),
            illuminatedFraction: illumination?.phase_fraction ?? (entry.id === "earth" || entry.id === "sun" ? 1 : null),
            visualMagnitude: illumination?.mag ?? null,
            eclipticLongitudeDeg: longitudeDegrees(ecl),
            observerDirection: normalizeVector(observerVector),
            sunDirection: normalizeVector(sunVector),
            geocentricDistanceKm:
              illumination?.geo_dist !== undefined ? illumination.geo_dist * KM_PER_AU : entry.id === "earth" ? 0 : null,
          },
        ];
      }),
  );
}

export function createSolarSystemOrbitPaths(entries, date = new Date()) {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();

  return entries
    .filter(
      (entry) =>
        entry.category === "solar-system" &&
        entry.astronomyBody &&
        entry.kind !== "moon" &&
        entry.id !== "sun" &&
        Number.isFinite(entry.stats?.orbitalPeriodDays),
    )
    .map((entry) => {
      const body = astronomyBodyMap[entry.id];
      const orbitalPeriodDays = Math.abs(entry.stats.orbitalPeriodDays);
      const points = [];

      for (let index = 0; index <= ORBIT_SAMPLE_COUNT; index += 1) {
        const offsetDays = (orbitalPeriodDays * index) / ORBIT_SAMPLE_COUNT;
        const sampleDate = new Date(safeDate.getTime() + offsetDays * 24 * 60 * 60 * 1000);
        const ecliptic = eqjToEcliptic(HelioVector(body, new AstroTime(sampleDate)));

        points.push({
          x: ecliptic.x,
          y: ecliptic.z,
          z: ecliptic.y,
        });
      }

      return {
        id: entry.id,
        name: entry.name,
        kind: entry.kind,
        points,
      };
    });
}

export function formatDistanceAu(value) {
  if (value === null || value === undefined) {
    return null;
  }

  return `${value.toFixed(value < 10 ? 3 : 2)} AU`;
}

export function formatDistanceKm(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)} million km`;
  }

  return `${Math.round(value).toLocaleString()} km`;
}

export function formatPhase(value) {
  if (value === null || value === undefined) {
    return null;
  }

  return `${(value * 100).toFixed(1)}% illuminated`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

export function toLocalDateTimeValue(date) {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  return `${safeDate.getFullYear()}-${pad(safeDate.getMonth() + 1)}-${pad(safeDate.getDate())}T${pad(safeDate.getHours())}:${pad(safeDate.getMinutes())}`;
}

export function formatSimulationTimeLabel(date) {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  return safeDate.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}
