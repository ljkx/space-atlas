const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;
const KM_PER_PC = 3.085677581491367e13;
const MAS_TO_DEG = 1 / 3_600_000;

const equatorialToGalacticMatrix = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function normalizeDegrees(value) {
  return ((value % 360) + 360) % 360;
}

function multiplyMatrixAndVector(matrix, vector) {
  return matrix.map((row) => row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2]);
}

function toGalacticCartesian(raDeg, decDeg, distancePc) {
  const ra = (raDeg * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  const equatorial = [
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
  ];
  const [gx, gy, gz] = multiplyMatrixAndVector(equatorialToGalacticMatrix, equatorial);

  return {
    x: Number((gx * distancePc).toFixed(4)),
    y: Number((gz * distancePc).toFixed(4)),
    z: Number((gy * distancePc).toFixed(4)),
  };
}

function toDecimalYear(date) {
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const next = Date.UTC(year + 1, 0, 1);
  return year + (date.getTime() - start) / (next - start);
}

function propagateStar(star, targetDate) {
  const targetYear = toDecimalYear(targetDate);
  const referenceEpoch = Number.isFinite(star.refEpoch) ? star.refEpoch : 2016;
  const years = targetYear - referenceEpoch;

  if (!Number.isFinite(star.pmra) && !Number.isFinite(star.pmdec) && !Number.isFinite(star.radialVelocityKmS)) {
    return {
      ...star,
      yearsFromReference: years,
    };
  }

  const baseDecRad = (star.dec * Math.PI) / 180;
  const cosDec = Math.max(Math.abs(Math.cos(baseDecRad)), 1e-6);
  const ra = normalizeDegrees(star.ra + (((star.pmra ?? 0) * years * MAS_TO_DEG) / cosDec));
  const dec = clamp(star.dec + (star.pmdec ?? 0) * years * MAS_TO_DEG, -89.999999, 89.999999);

  const radialVelocityKmS = Number.isFinite(star.radialVelocityKmS) ? star.radialVelocityKmS : 0;
  const distancePc = Math.max(0.001, star.distancePc + (radialVelocityKmS * years * YEAR_MS) / KM_PER_PC);
  const position = toGalacticCartesian(ra, dec, distancePc);

  return {
    ...star,
    ...position,
    ra: Number(ra.toFixed(6)),
    dec: Number(dec.toFixed(6)),
    distancePc: Number(distancePc.toFixed(4)),
    yearsFromReference: Number(years.toFixed(2)),
  };
}

export function buildGaiaFrame(stars, targetDate, zoomMetric = 1) {
  if (!stars.length) {
    return {
      stars: [],
      lodLabel: "No Gaia stars",
      lodKey: "none",
      yearsFromReference: 0,
    };
  }

  const maxStars =
    zoomMetric < 0.9 ? 900 : zoomMetric < 1.15 ? 1600 : zoomMetric < 1.5 ? 2400 : zoomMetric < 2 ? 3200 : stars.length;

  const visibleStars = stars
    .slice(0, maxStars)
    .map((star) => (Math.abs((star.refEpoch ?? 2016) - toDecimalYear(targetDate)) < 0.001 ? star : propagateStar(star, targetDate)));

  const yearsFromReference = visibleStars[0]?.yearsFromReference ?? toDecimalYear(targetDate) - (stars[0]?.refEpoch ?? 2016);
  const lodKey = maxStars < stars.length ? "adaptive" : "full";

  return {
    stars: visibleStars,
    lodLabel: `${visibleStars.length.toLocaleString()} / ${stars.length.toLocaleString()} Gaia DR3 stars`,
    lodKey,
    yearsFromReference: Number(yearsFromReference.toFixed(2)),
  };
}
