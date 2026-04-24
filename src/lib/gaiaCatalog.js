const LIGHT_YEARS_PER_PARSEC = 3.261563777;

function formatNumber(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "Unknown";
}

function formatSigned(value, digits = 2) {
  if (!Number.isFinite(value)) {
    return "Unknown";
  }

  return `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;
}

function colorToHex(colorValue) {
  if (typeof colorValue !== "string") {
    return "#f0d4b0";
  }

  const match = colorValue.match(/\d+(\.\d+)?/g);
  if (!match || match.length < 3) {
    return "#f0d4b0";
  }

  return `#${match
    .slice(0, 3)
    .map((part) => Math.max(0, Math.min(255, Math.round(Number(part)))).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function buildGaiaCatalogObject(star) {
  const distanceLightYears = Number.isFinite(star.distancePc)
    ? star.distancePc * LIGHT_YEARS_PER_PARSEC
    : null;
  const baseColor = colorToHex(star.color);
  const properMotionTotal = Math.hypot(star.pmra ?? 0, star.pmdec ?? 0);

  return {
    id: `gaia-${star.id}`,
    name: `Gaia DR3 ${star.id}`,
    kind: "star",
    category: "gaia-star",
    system: "Gaia DR3 local sample",
    aliases: [String(star.id)],
    searchTerms: ["gaia dr3", "catalog source", "local star"],
    description:
      "A Gaia DR3 catalog source from the local stellar sample. Its position, parallax, color, magnitude, and proper motion are catalog measurements.",
    stats: {
      distanceLightYears,
      gMag: star.gMag,
      bpRp: star.bpRp,
      parallaxMas: star.parallax,
      properMotionMasYr: Number.isFinite(properMotionTotal) ? properMotionTotal : null,
    },
    scenePosition:
      Number.isFinite(star.x) && Number.isFinite(star.y) && Number.isFinite(star.z)
        ? {
            x: star.x * 0.12,
            y: star.y * 0.12,
            z: star.z * 0.12,
          }
        : null,
    render: {
      family: "star",
      styleKey: "gaia-source",
      baseColor,
      glowColor: baseColor,
      renderSourceLabel: "Gaia DR3 catalog source",
      renderSourceNote:
        "This source is rendered from Gaia DR3 photometry and position data. The close-up star surface is a spectral visualization, not a direct image.",
    },
    facts: [
      ["Catalog", "Gaia DR3"],
      ["Source ID", String(star.id)],
      ["Distance", distanceLightYears ? `${distanceLightYears.toFixed(distanceLightYears < 10 ? 2 : 1)} light-years` : "Unknown"],
      ["G magnitude", formatNumber(star.gMag, 3)],
      ["BP-RP color", formatNumber(star.bpRp, 3)],
      ["Parallax", `${formatNumber(star.parallax, 3)} mas`],
      ["RA / Dec", `${formatNumber(star.ra, 5)} deg, ${formatSigned(star.dec, 5)} deg`],
      ["Proper motion", `${formatNumber(properMotionTotal, 2)} mas/year`],
    ],
    notes: [
      "Gaia source IDs are not common star names; they identify measured catalog sources.",
      "Only catalog-backed Gaia sources are selectable. The broad Milky Way model particles are not selectable as real objects.",
    ],
    sources: [
      {
        label: "ESA Gaia Archive",
        url: "https://www.cosmos.esa.int/web/gaia-users/archive/programmatic-access",
      },
    ],
  };
}
