const horizonsBodyCodes = {
  sun: "10",
  mercury: "199",
  venus: "299",
  earth: "399",
  moon: "301",
  mars: "499",
  jupiter: "599",
  saturn: "699",
  uranus: "799",
  neptune: "899",
  pluto: "999",
};

function compactDate(date) {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  return safeDate.toISOString().slice(0, 10);
}

export function buildHorizonsVectorUrl(object, date, format = "text") {
  const bodyCode = horizonsBodyCodes[object.id];
  if (!bodyCode) {
    return null;
  }

  const startTime = compactDate(date);
  const stopTime = compactDate(new Date(new Date(startTime).getTime() + 24 * 60 * 60 * 1000));
  const params = new URLSearchParams();

  params.set("format", format);
  params.set("COMMAND", `'${bodyCode}'`);
  params.set("OBJ_DATA", "NO");
  params.set("MAKE_EPHEM", "YES");
  params.set("EPHEM_TYPE", "VECTORS");
  params.set("CENTER", "'500@10'");
  params.set("START_TIME", `'${startTime}'`);
  params.set("STOP_TIME", `'${stopTime}'`);
  params.set("STEP_SIZE", "'1 d'");
  params.set("OUT_UNITS", "'AU-D'");
  params.set("VEC_TABLE", "'2'");
  params.set("REF_PLANE", "'ECLIPTIC'");

  return `https://ssd.jpl.nasa.gov/api/horizons.api?${params.toString()}`;
}

export function buildSourceQualityGrade(object) {
  const hasObservedTexture =
    object.render?.textureUrl &&
    (
      object.render?.renderSourceLabel?.toLowerCase().includes("nasa") ||
      object.sources?.some((source) => source.label.toLowerCase().includes("nasa"))
    );

  if (hasObservedTexture) {
    return {
      grade: "A",
      label: "observed surface data",
      description: "Visual rendering uses a cited NASA or mission-derived global map where available.",
      tone: "observed",
    };
  }

  if (object.astronomyBody || object.category === "gaia-star" || object.category === "catalog-galaxy") {
    return {
      grade: "B",
      label: "catalog/computed data",
      description: "Position and facts are source-backed, while the close-up appearance may still be a controlled visualization.",
      tone: "data",
    };
  }

  if (object.category === "galaxy" || object.spatial || object.category === "named-star" || object.category === "deep-sky") {
    return {
      grade: "B",
      label: "catalog position",
      description: "Object placement and facts are catalog-backed; 3D appearance is compressed or representative when direct geometry is unavailable.",
      tone: "data",
    };
  }

  if (object.render?.family === "unresolved-body") {
    return {
      grade: "D",
      label: "appearance unresolved",
      description: "The atlas intentionally avoids invented surfaces for objects that have not been directly resolved.",
      tone: "caution",
    };
  }

  return {
    grade: "C",
    label: "scientific visualization",
    description: "Rendered appearance is a labeled visualization based on known type and cited facts, not a direct photo-map.",
    tone: "model",
  };
}

export function buildIntegrityBadges(object) {
  const badges = [];

  if (object.astronomyBody) {
    badges.push({
      id: "computed-ephemeris",
      label: "computed ephemeris",
      tone: "data",
    });
  }

  if (object.spatial || object.category === "named-star" || object.category === "deep-sky" || object.category === "gaia-star") {
    badges.push({
      id: "catalog-position",
      label: "catalog position",
      tone: "data",
    });
  }

  if (object.category === "galaxy" || object.category === "catalog-galaxy") {
    badges.push({
      id: "extragalactic-catalog",
      label: "extragalactic catalog",
      tone: "data",
    });
  }

  if (
    object.render?.textureUrl &&
    (
      object.render?.renderSourceLabel?.toLowerCase().includes("nasa") ||
      object.sources?.some((source) => source.label.toLowerCase().includes("nasa"))
    )
  ) {
    badges.push({
      id: "observed-image",
      label: "observed image",
      tone: "observed",
    });
  }

  if (object.render?.fillMissingMode === "unknown") {
    badges.push({
      id: "unknown-regions",
      label: "unknown regions marked",
      tone: "caution",
    });
  }

  if (object.render?.family === "unresolved-body") {
    badges.push({
      id: "unresolved",
      label: "unresolved",
      tone: "caution",
    });
  }

  if (
    object.render?.renderSourceLabel?.toLowerCase().includes("visualization") ||
    object.render?.family === "nebula" ||
    object.render?.family === "cluster" ||
    object.render?.family === "black-hole"
  ) {
    badges.push({
      id: "model-visualization",
      label: "model visualization",
      tone: "model",
    });
  }

  return badges.filter((badge, index, allBadges) => allBadges.findIndex((entry) => entry.id === badge.id) === index);
}

export function buildSourceRows(object, simulationTime) {
  const rows = [
    {
      label: "Physical facts",
      value: object.sources.map((source) => source.label).join(", "),
      note: "Displayed facts are copied from the listed source links in this catalog entry.",
      links: object.sources,
    },
  ];

  if (object.astronomyBody) {
    const horizonsUrl = buildHorizonsVectorUrl(object, simulationTime);

    rows.push({
      label: "Live position",
      value: "Astronomy Engine calculation",
      note: "Used for heliocentric/geocentric distances, illumination, and scene lighting direction.",
      links: [
        {
          label: "Astronomy Engine",
          url: "https://www.npmjs.com/package/astronomy-engine",
        },
        horizonsUrl
          ? {
              label: "NASA/JPL Horizons verification query",
              url: horizonsUrl,
            }
          : null,
      ].filter(Boolean),
    });
  }

  if (object.spatial) {
    rows.push({
      label: "Spatial marker",
      value: "SIMBAD galactic coordinates plus catalog distance",
      note: "Used only when both coordinates and a distance are present; otherwise the object is not placed as a galaxy marker.",
      links: [
        {
          label: "SIMBAD Astronomical Database",
          url: "https://simbad.cds.unistra.fr/simbad/",
        },
      ],
    });
  }

  if (object.category === "gaia-star") {
    rows.push({
      label: "Catalog source",
      value: "Gaia DR3 local stellar sample",
      note: "The object was selected directly from the rendered Gaia DR3 neighborhood sample.",
      links: [
        {
          label: "ESA Gaia Archive",
          url: "https://www.cosmos.esa.int/web/gaia-users/archive/programmatic-access",
        },
      ],
    });
  }

  if (object.category === "catalog-galaxy" || object.category === "galaxy") {
    rows.push({
      label: "Galaxy catalog",
      value: object.distanceMethod ?? "Cataloged extragalactic object",
      note:
        object.category === "catalog-galaxy"
          ? "Generated OpenNGC markers use J2000 sky position and a redshift-derived Hubble-flow distance. This is not used for local-velocity-dominated galaxies."
          : "Curated nearby/notable galaxies use explicit catalog facts rather than redshift-only placement when local velocities would dominate.",
      links: [
        {
          label: "OpenNGC",
          url: "https://github.com/mattiaverga/OpenNGC",
        },
        {
          label: "NASA/IPAC Extragalactic Database",
          url: "https://ned.ipac.caltech.edu/",
        },
      ],
    });
  }

  rows.push({
    label: "Rendering",
    value: object.render?.renderSourceLabel ?? "Scientific visualization",
    note:
      object.render?.renderSourceNote ??
      "This render is a controlled visualization when no direct full-surface observation exists.",
    links: object.render?.textureUrl ? object.sources : [],
  });

  return rows;
}
