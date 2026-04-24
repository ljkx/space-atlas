function formatMaybe(value, suffix = "", digits = 2) {
  return Number.isFinite(value) ? `${value.toFixed(digits)}${suffix}` : "Unknown";
}

function morphologyColor(morphology) {
  if (morphology === "spiral") {
    return "#d8e4ff";
  }

  if (morphology === "irregular") {
    return "#cdebc5";
  }

  if (morphology === "elliptical/lenticular") {
    return "#f0d2a2";
  }

  return "#d9dcff";
}

export function buildCatalogGalaxyObject(galaxy) {
  const distanceLabel = Number.isFinite(galaxy.distanceMillionLightYears)
    ? `${galaxy.distanceMillionLightYears.toLocaleString(undefined, { maximumFractionDigits: 2 })} million light-years`
    : "Unknown";
  const angularSize =
    Number.isFinite(galaxy.majorAxisArcmin) && Number.isFinite(galaxy.minorAxisArcmin)
      ? `${galaxy.majorAxisArcmin} x ${galaxy.minorAxisArcmin} arcmin`
      : null;

  return {
    id: galaxy.id,
    name: galaxy.name,
    kind: "galaxy",
    category: "catalog-galaxy",
    system: galaxy.constellation ? `Constellation ${galaxy.constellation}` : "Extragalactic catalog",
    aliases: galaxy.aliases ?? [galaxy.catalogName].filter(Boolean),
    searchTerms: ["openngc", "galaxy", "extragalactic", galaxy.morphology].filter(Boolean),
    description:
      "A cataloged extragalactic object from the OpenNGC-derived rendering layer. Its sky position is catalog-backed; its atlas distance is a redshift-derived Hubble-flow estimate.",
    distanceMethod: galaxy.distanceMethod,
    extragalactic: {
      raDeg: galaxy.raDeg,
      decDeg: galaxy.decDeg,
      distanceMillionLightYears: galaxy.distanceMillionLightYears,
      distanceMethod: galaxy.distanceMethod,
    },
    stats: {
      distanceMillionLightYears: galaxy.distanceMillionLightYears,
      redshift: galaxy.redshift,
      radialVelocityKmS: galaxy.radialVelocityKmS,
      magnitude: galaxy.magnitude,
      majorAxisArcmin: galaxy.majorAxisArcmin,
      minorAxisArcmin: galaxy.minorAxisArcmin,
    },
    render: {
      family: "galaxy",
      baseColor: morphologyColor(galaxy.morphology),
      styleKey: galaxy.morphology ?? "galaxy",
      renderSourceLabel: "OpenNGC catalog marker",
      renderSourceNote:
        "This is a small atlas marker from catalog position and type data, not a resolved image of the galaxy.",
    },
    facts: [
      ["Catalog", galaxy.catalogName],
      ["Morphology", galaxy.hubbleType ?? galaxy.morphology ?? "Galaxy"],
      ["Distance estimate", distanceLabel],
      ["Redshift", formatMaybe(galaxy.redshift, "", 5)],
      ["Radial velocity", Number.isFinite(galaxy.radialVelocityKmS) ? `${galaxy.radialVelocityKmS.toLocaleString()} km/s` : "Unknown"],
      ["J2000 RA / Dec", `${formatMaybe(galaxy.raDeg, " deg", 4)}, ${formatMaybe(galaxy.decDeg, " deg", 4)}`],
      ["Magnitude", formatMaybe(galaxy.magnitude, "", 2)],
      ["Angular size", angularSize],
    ].filter(([, value]) => value !== null && value !== undefined),
    notes: [
      "OpenNGC rendering is intentionally a marker layer. It does not claim resolved galaxy structure.",
      "Distances in this generated layer use catalog redshift and Hubble-law scaling, so they are labeled as estimates.",
    ],
    sources: [
      {
        label: "OpenNGC",
        url: "https://github.com/mattiaverga/OpenNGC",
      },
      {
        label: "NASA/IPAC Extragalactic Database",
        url: "https://ned.ipac.caltech.edu/",
      },
    ],
  };
}
