function buildFactTable(rows) {
  return rows.filter(([, value]) => value !== null && value !== undefined);
}

const solarSystemSources = [
  {
    label: "NASA Planetary Fact Sheet",
    url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/",
  },
  {
    label: "NASA Solar System Exploration",
    url: "https://science.nasa.gov/solar-system/",
  },
];

const stellarCatalogSources = [
  {
    label: "SIMBAD Astronomical Database",
    url: "https://simbad.cds.unistra.fr/simbad/",
  },
];

const deepSkySources = [
  {
    label: "SIMBAD Astronomical Database",
    url: "https://simbad.cds.unistra.fr/simbad/",
  },
  {
    label: "NASA/IPAC Extragalactic and Infrared Archives",
    url: "https://irsa.ipac.caltech.edu/frontpage/",
  },
];

const exoplanetSources = [
  {
    label: "NASA Exoplanet Archive",
    url: "https://exoplanetarchive.ipac.caltech.edu/",
  },
  {
    label: "SIMBAD Astronomical Database",
    url: "https://simbad.cds.unistra.fr/simbad/",
  },
];

const galaxySources = [
  {
    label: "NASA/IPAC Extragalactic Database",
    url: "https://ned.ipac.caltech.edu/",
  },
  {
    label: "NASA Hubble Messier Catalog",
    url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/",
  },
];

const catalogSpatialData = {
  "proxima-centauri": {
    galacticLongitudeDeg: 313.9398620493784,
    galacticLatitudeDeg: -1.9271491330428,
  },
  "alpha-centauri-a": {
    galacticLongitudeDeg: 315.73417134,
    galacticLatitudeDeg: -0.67965625,
  },
  "sirius-a": {
    galacticLongitudeDeg: 227.23029126,
    galacticLatitudeDeg: -8.89028121,
  },
  vega: {
    galacticLongitudeDeg: 67.44820813,
    galacticLatitudeDeg: 19.23725227,
  },
  polaris: {
    galacticLongitudeDeg: 123.28054967,
    galacticLatitudeDeg: 26.46139598,
  },
  betelgeuse: {
    galacticLongitudeDeg: 199.78723619,
    galacticLatitudeDeg: -8.95860329,
  },
  "barnards-star": {
    galacticLongitudeDeg: 31.0087027177046,
    galacticLatitudeDeg: 14.0626510150033,
  },
  "orion-nebula": {
    galacticLongitudeDeg: 209.0095,
    galacticLatitudeDeg: -19.3818,
  },
  pleiades: {
    galacticLongitudeDeg: 166.4581,
    galacticLatitudeDeg: -23.532,
  },
  "omega-centauri": {
    galacticLongitudeDeg: 309.10202,
    galacticLatitudeDeg: 14.96833,
  },
  "lagoon-nebula": {
    galacticLongitudeDeg: 5.9575,
    galacticLatitudeDeg: -1.1667,
  },
  "eagle-nebula": {
    galacticLongitudeDeg: 16.9615,
    galacticLatitudeDeg: 0.8106,
  },
  "sagittarius-a-star": {
    galacticLongitudeDeg: 359.94487501,
    galacticLatitudeDeg: -0.04391769,
  },
};

function mergeSources(defaultSources, customSources = []) {
  const seen = new Set();

  return [...customSources, ...defaultSources].filter((source) => {
    const key = `${source.label}:${source.url}`;
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function solarBody(config) {
  return {
    category: "solar-system",
    aliases: [],
    searchTerms: [],
    notes: [],
    ...config,
    spatial: config.spatial ?? catalogSpatialData[config.id] ?? null,
    sources: mergeSources(solarSystemSources, config.sources),
  };
}

function namedStar(config) {
  return {
    category: "named-star",
    aliases: [],
    searchTerms: [],
    notes: [],
    ...config,
    spatial: config.spatial ?? catalogSpatialData[config.id] ?? null,
    sources: mergeSources(stellarCatalogSources, config.sources),
  };
}

function deepSkyObject(config) {
  return {
    category: "deep-sky",
    aliases: [],
    searchTerms: [],
    notes: [],
    ...config,
    spatial: config.spatial ?? catalogSpatialData[config.id] ?? null,
    sources: mergeSources(deepSkySources, config.sources),
  };
}

function exoplanet(config) {
  return {
    category: "exoplanet",
    aliases: [],
    searchTerms: [],
    notes: [],
    ...config,
    spatial: config.spatial ?? catalogSpatialData[config.id] ?? null,
    sources: mergeSources(exoplanetSources, config.sources),
  };
}

function galaxy(config) {
  return {
    category: "galaxy",
    aliases: [],
    searchTerms: ["galaxy", "extragalactic"],
    notes: [],
    ...config,
    sources: mergeSources(galaxySources, config.sources),
  };
}

export const catalogEntries = [
  solarBody({
    id: "sun",
    name: "Sun",
    kind: "star",
    system: "Solar System",
    aliases: ["sol"],
    description:
      "The Sun is the G-type main-sequence star at the center of our solar system and the gravitational anchor for the planets, dwarf planets, and smaller bodies shown here.",
    astronomyBody: "Sun",
    stats: {
      spectralClass: "G2V",
      effectiveTemperatureK: 5772,
      diameterKm: 1392700,
    },
    render: {
      family: "star",
      styleKey: "sun",
      baseColor: "#ffd27d",
      glowColor: "#ff9940",
      renderSourceLabel: "Scientific solar visualization",
      renderSourceNote:
        "The Sun is currently shown as a scientific visualization rather than with a wrapped photo texture, because the sourced NASA solar image available in this build is a flat full-disk observation, not a true globe map.",
    },
    facts: buildFactTable([
      ["Type", "G2V main-sequence star"],
      ["Diameter", "1,392,700 km"],
      ["Effective temperature", "5,772 K"],
      ["Role", "Center of the solar system"],
    ]),
    sources: [
      {
        label: "NASA Photojournal - Full Disk Image of the Sun, March 26, 2007",
        url: "https://science.nasa.gov/photojournal/full-disk-image-of-the-sun-march-26-2007/",
      },
    ],
  }),
  solarBody({
    id: "mercury",
    name: "Mercury",
    kind: "planet",
    system: "Solar System",
    aliases: ["hermes"],
    description:
      "Mercury is the innermost planet, heavily cratered and airless, with a slow day-night cycle and a surface shaped by impacts, scarps, and ancient volcanic plains.",
    astronomyBody: "Mercury",
    stats: {
      diameterKm: 4879,
      meanDistanceAu: 0.387,
      orbitalPeriodDays: 87.97,
      rotationHours: 1407.6,
    },
    render: {
      family: "rocky",
      textureUrl: "/textures/mercury-map.jpg",
      fillMissingMode: "unknown",
      missingDataColor: "#7f848b",
      renderSourceLabel: "NASA global mosaic",
      renderSourceNote:
        "Mercury uses a NASA MESSENGER global mosaic. Areas without full coverage are marked as unknown instead of being guessed.",
    },
    facts: buildFactTable([
      ["Type", "Terrestrial planet"],
      ["Diameter", "4,879 km"],
      ["Mean distance from Sun", "0.387 AU"],
      ["Year length", "87.97 Earth days"],
    ]),
    notes: ["Mercury uses a NASA MESSENGER global mosaic, with unknown areas marked rather than invented."],
    sources: [
      {
        label: "NASA - Mercury",
        url: "https://science.nasa.gov/3d-resources/mercury/",
      },
    ],
  }),
  solarBody({
    id: "venus",
    name: "Venus",
    kind: "planet",
    system: "Solar System",
    aliases: ["evening star", "morning star"],
    description:
      "Venus is a rocky planet wrapped in a dense reflective cloud deck. In visible light it appears smooth and bright because the surface is hidden below its atmosphere.",
    astronomyBody: "Venus",
    stats: {
      diameterKm: 12104,
      meanDistanceAu: 0.723,
      orbitalPeriodDays: 224.7,
      rotationHours: -5832.5,
    },
    render: {
      family: "venus-clouds",
      atmosphereColor: "#f7d9ab",
      baseColor: "#d8c49b",
      renderSourceLabel: "Observed atmospheric appearance",
      renderSourceNote:
        "Venus is shown as a cloud-covered world because its solid surface is hidden in visible light. The NASA radar surface map is kept as a source reference, not a visible-surface texture.",
    },
    facts: buildFactTable([
      ["Type", "Terrestrial planet"],
      ["Diameter", "12,104 km"],
      ["Mean distance from Sun", "0.723 AU"],
      ["Year length", "224.7 Earth days"],
    ]),
    sources: [
      {
        label: "NASA - Venus",
        url: "https://science.nasa.gov/3d-resources/venus/",
      },
    ],
  }),
  solarBody({
    id: "earth",
    name: "Earth",
    kind: "planet",
    system: "Solar System",
    aliases: ["terra", "blue planet"],
    description:
      "Earth is the only known planet with stable surface oceans and a biosphere. Its visible surface here uses NASA Blue Marble imagery.",
    astronomyBody: "Earth",
    stats: {
      diameterKm: 12756,
      meanDistanceAu: 1,
      orbitalPeriodDays: 365.26,
      rotationHours: 23.93,
      moons: 1,
    },
    render: {
      family: "earth",
      textureUrl: "/textures/earth-blue-marble.jpg",
      atmosphereColor: "#66aaff",
      renderSourceLabel: "NASA Blue Marble texture",
      renderSourceNote: "Earth uses NASA Blue Marble visible-light globe imagery.",
    },
    facts: buildFactTable([
      ["Type", "Terrestrial planet"],
      ["Diameter", "12,756 km"],
      ["Mean distance from Sun", "1 AU"],
      ["Sidereal day", "23.93 hours"],
    ]),
    sources: [
      {
        label: "NASA Blue Marble",
        url: "https://earthobservatory.nasa.gov/features/BlueMarble/BlueMarble_2002.php",
      },
    ],
  }),
  solarBody({
    id: "moon",
    name: "Moon",
    kind: "moon",
    system: "Earth system",
    aliases: ["luna"],
    description:
      "Earth's Moon is a tidally locked rocky satellite with dark basaltic maria, bright highlands, and a preserved record of early impact history.",
    astronomyBody: "Moon",
    stats: {
      diameterKm: 3475,
      averageDistanceKm: 384400,
      orbitalPeriodDays: 27.32,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/moon.jpg",
    },
    facts: buildFactTable([
      ["Type", "Natural satellite"],
      ["Diameter", "3,475 km"],
      ["Average Earth distance", "384,400 km"],
      ["Orbital period", "27.32 Earth days"],
    ]),
  }),
  solarBody({
    id: "mars",
    name: "Mars",
    kind: "planet",
    system: "Solar System",
    aliases: ["red planet"],
    description:
      "Mars is a cold desert planet with iron-rich dust, giant shield volcanoes, canyons, and seasonal polar caps.",
    astronomyBody: "Mars",
    stats: {
      diameterKm: 6792,
      meanDistanceAu: 1.524,
      orbitalPeriodDays: 686.98,
      rotationHours: 24.62,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/mars.jpg",
      atmosphereColor: "#d4784f",
      renderSourceLabel: "NASA global mosaic",
      renderSourceNote: "Mars uses a NASA/USGS full-globe map derived from Viking imagery.",
    },
    facts: buildFactTable([
      ["Type", "Terrestrial planet"],
      ["Diameter", "6,792 km"],
      ["Mean distance from Sun", "1.524 AU"],
      ["Year length", "686.98 Earth days"],
    ]),
    sources: [
      {
        label: "NASA - Mars",
        url: "https://science.nasa.gov/3d-resources/mars/",
      },
    ],
  }),
  solarBody({
    id: "jupiter",
    name: "Jupiter",
    kind: "planet",
    system: "Solar System",
    aliases: ["jove"],
    description:
      "Jupiter is the largest planet in the solar system, a gas giant with powerful atmospheric banding, cyclones, and the Great Red Spot.",
    astronomyBody: "Jupiter",
    stats: {
      diameterKm: 142984,
      meanDistanceAu: 5.203,
      orbitalPeriodDays: 4332.59,
      rotationHours: 9.93,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/jupiter.jpg",
      renderSourceLabel: "NASA global mosaic",
      renderSourceNote: "Jupiter uses a NASA full-globe texture derived from Voyager imagery.",
    },
    facts: buildFactTable([
      ["Type", "Gas giant"],
      ["Diameter", "142,984 km"],
      ["Mean distance from Sun", "5.203 AU"],
      ["Year length", "11.86 Earth years"],
    ]),
    sources: [
      {
        label: "NASA - Jupiter",
        url: "https://science.nasa.gov/3d-resources/jupiter/",
      },
    ],
  }),
  solarBody({
    id: "saturn",
    name: "Saturn",
    kind: "planet",
    system: "Solar System",
    description:
      "Saturn is a gas giant with a bright ring system made mostly of water ice particles and a softly banded upper atmosphere.",
    astronomyBody: "Saturn",
    stats: {
      diameterKm: 120536,
      meanDistanceAu: 9.537,
      orbitalPeriodDays: 10759.22,
      rotationHours: 10.7,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/saturn.jpg",
      rings: {
        innerScale: 1.48,
        outerScale: 2.55,
        color: "#d8c8a2",
        style: "saturn",
      },
      renderSourceLabel: "NASA global mosaic",
      renderSourceNote: "Saturn uses a NASA full-globe texture. The ring rendering follows the major observed ring divisions.",
    },
    facts: buildFactTable([
      ["Type", "Gas giant"],
      ["Diameter", "120,536 km"],
      ["Mean distance from Sun", "9.537 AU"],
      ["Year length", "29.45 Earth years"],
    ]),
    notes: ["Saturn uses NASA's official 3D resource full-globe map for visualization."],
    sources: [
      {
        label: "NASA - Saturn",
        url: "https://science.nasa.gov/3d-resources/saturn/",
      },
    ],
  }),
  solarBody({
    id: "uranus",
    name: "Uranus",
    kind: "planet",
    system: "Solar System",
    description:
      "Uranus is an ice giant with methane-rich upper layers and an extreme axial tilt that leaves it effectively rolling around the Sun on its side.",
    astronomyBody: "Uranus",
    stats: {
      diameterKm: 51118,
      meanDistanceAu: 19.191,
      orbitalPeriodDays: 30688.5,
      rotationHours: -17.24,
    },
    render: {
      family: "ice-giant-observed",
      baseColor: "#9ad7df",
      atmosphereColor: "#caf2f4",
      rings: {
        innerScale: 1.52,
        outerScale: 2.08,
        color: "#9ab8bd",
        style: "uranus",
      },
      renderSourceLabel: "Observed atmospheric appearance",
      renderSourceNote:
        "Uranus is shown as a methane-rich, nearly featureless atmospheric disk with rings. This view is intentionally atmospheric rather than a guessed solid-surface texture.",
    },
    facts: buildFactTable([
      ["Type", "Ice giant"],
      ["Diameter", "51,118 km"],
      ["Mean distance from Sun", "19.191 AU"],
      ["Year length", "84.0 Earth years"],
    ]),
    notes: ["Uranus is shown as an atmospheric world, not a guessed surface map."],
  }),
  solarBody({
    id: "neptune",
    name: "Neptune",
    kind: "planet",
    system: "Solar System",
    description:
      "Neptune is a deep-blue ice giant with methane in its upper atmosphere and fast-moving cloud systems driven by powerful winds.",
    astronomyBody: "Neptune",
    stats: {
      diameterKm: 49528,
      meanDistanceAu: 30.069,
      orbitalPeriodDays: 60182,
      rotationHours: 16.11,
    },
    render: {
      family: "ice-giant-observed",
      baseColor: "#386fce",
      atmosphereColor: "#7aa2ff",
      renderSourceLabel: "Observed atmospheric appearance",
      renderSourceNote:
        "Neptune is shown as a deep-blue atmospheric world rather than with a fictional surface texture.",
    },
    facts: buildFactTable([
      ["Type", "Ice giant"],
      ["Diameter", "49,528 km"],
      ["Mean distance from Sun", "30.069 AU"],
      ["Year length", "164.8 Earth years"],
    ]),
    notes: ["Neptune is rendered as an atmospheric world rather than with a fictional surface texture."],
    sources: [
      {
        label: "NASA - Neptune",
        url: "https://science.nasa.gov/3d-resources/neptune/",
      },
    ],
  }),
  solarBody({
    id: "pluto",
    name: "Pluto",
    kind: "dwarf-planet",
    system: "Kuiper Belt",
    description:
      "Pluto is a dwarf planet with nitrogen-ice plains, reddish organic-rich terrain, and complex seasonal volatile transport across its surface.",
    astronomyBody: "Pluto",
    stats: {
      diameterKm: 2376,
      meanDistanceAu: 39.482,
      orbitalPeriodDays: 90560,
      rotationHours: -153.29,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/pluto-map.jpg",
      fillMissingMode: "unknown",
      missingDataColor: "#756761",
      renderSourceLabel: "New Horizons global color map",
      renderSourceNote:
        "Pluto uses a New Horizons global color map. Areas still unseen by the spacecraft are marked as unknown instead of being filled with invented terrain.",
    },
    facts: buildFactTable([
      ["Type", "Dwarf planet"],
      ["Diameter", "2,376 km"],
      ["Mean distance from Sun", "39.482 AU"],
      ["Year length", "248 Earth years"],
    ]),
    notes: ["Pluto uses a New Horizons global color map, with unknown areas marked rather than invented."],
    sources: [
      {
        label: "NASA - Pluto Global Color Map",
        url: "https://science.nasa.gov/resource/pluto-global-color-map/",
      },
    ],
  }),
  solarBody({
    id: "io",
    name: "Io",
    kind: "moon",
    system: "Jupiter system",
    searchTerms: ["volcanic moon"],
    description:
      "Io is Jupiter's innermost large moon and the most volcanically active world in the solar system, covered in sulfur-rich deposits.",
    stats: {
      diameterKm: 3643,
      orbitalPeriodDays: 1.769,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/io.jpg",
      fillMissingMode: "unknown",
      missingDataColor: "#8a7b5a",
      renderSourceLabel: "NASA/USGS global mosaic",
      renderSourceNote:
        "Io uses a NASA/USGS Voyager-based global mosaic. Unobserved polar gaps are marked as unknown instead of being guessed.",
    },
    facts: buildFactTable([
      ["Type", "Jovian moon"],
      ["Diameter", "3,643 km"],
      ["Orbital period", "1.769 Earth days"],
      ["Surface", "Sulfur-rich volcanism"],
    ]),
    sources: [
      {
        label: "NASA - Jupiter - Io (A)",
        url: "https://science.nasa.gov/3d-resources/jupiter-io-a/",
      },
    ],
  }),
  solarBody({
    id: "europa",
    name: "Europa",
    kind: "moon",
    system: "Jupiter system",
    description:
      "Europa is an icy moon with a fractured shell and strong evidence for a global subsurface ocean beneath the surface ice.",
    stats: {
      diameterKm: 3122,
      orbitalPeriodDays: 3.551,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/europa.jpg",
      renderSourceLabel: "NASA/USGS global mosaic",
      renderSourceNote: "Europa uses a NASA/USGS Voyager-based global mosaic.",
    },
    facts: buildFactTable([
      ["Type", "Jovian moon"],
      ["Diameter", "3,122 km"],
      ["Orbital period", "3.551 Earth days"],
      ["Surface", "Water ice with reddish fractures"],
    ]),
    sources: [
      {
        label: "NASA - Jupiter - Europa",
        url: "https://science.nasa.gov/3d-resources/jupiter-europa/",
      },
    ],
  }),
  solarBody({
    id: "ganymede",
    name: "Ganymede",
    kind: "moon",
    system: "Jupiter system",
    description:
      "Ganymede is the largest moon in the solar system, a water-ice and rock world with bright grooved terrain and its own magnetic field.",
    stats: {
      diameterKm: 5268,
      orbitalPeriodDays: 7.155,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/ganymede.jpg",
      renderSourceLabel: "NASA/USGS global mosaic",
      renderSourceNote: "Ganymede uses a NASA/USGS Voyager-based global mosaic.",
    },
    facts: buildFactTable([
      ["Type", "Jovian moon"],
      ["Diameter", "5,268 km"],
      ["Orbital period", "7.155 Earth days"],
      ["Distinction", "Largest moon in the solar system"],
    ]),
    sources: [
      {
        label: "NASA - Jupiter - Ganymede",
        url: "https://science.nasa.gov/3d-resources/jupiter-ganymede/",
      },
    ],
  }),
  solarBody({
    id: "callisto",
    name: "Callisto",
    kind: "moon",
    system: "Jupiter system",
    description:
      "Callisto is a dark, ancient, heavily cratered icy moon that preserves one of the oldest surfaces in the outer solar system.",
    stats: {
      diameterKm: 4821,
      orbitalPeriodDays: 16.689,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/callisto.jpg",
      renderSourceLabel: "NASA/USGS global mosaic",
      renderSourceNote: "Callisto uses a NASA/USGS Voyager-based global mosaic.",
    },
    facts: buildFactTable([
      ["Type", "Jovian moon"],
      ["Diameter", "4,821 km"],
      ["Orbital period", "16.689 Earth days"],
      ["Surface", "Ancient impact-saturated crust"],
    ]),
    sources: [
      {
        label: "NASA - Jupiter - Callisto",
        url: "https://science.nasa.gov/3d-resources/jupiter-callisto/",
      },
    ],
  }),
  solarBody({
    id: "titan",
    name: "Titan",
    kind: "moon",
    system: "Saturn system",
    description:
      "Titan is Saturn's largest moon, veiled by a dense nitrogen atmosphere and known for methane clouds, rain, and surface seas.",
    stats: {
      diameterKm: 5150,
      orbitalPeriodDays: 15.945,
    },
    render: {
      family: "titan-haze",
      baseColor: "#ae7f43",
      atmosphereColor: "#efbf73",
      renderSourceLabel: "Observed atmospheric appearance",
      renderSourceNote:
        "Titan is shown as a hazy orange world because its visible appearance is dominated by atmosphere. NASA's Titan 3D texture page explicitly labels that texture fictional, so it is not used here as a surface map.",
    },
    facts: buildFactTable([
      ["Type", "Saturnian moon"],
      ["Diameter", "5,150 km"],
      ["Orbital period", "15.945 Earth days"],
      ["Atmosphere", "Dense nitrogen with methane"],
    ]),
    notes: ["Titan is rendered as a haze-dominated moon rather than with an invented visible-light surface."],
    sources: [
      {
        label: "NASA - Saturn - Titan",
        url: "https://science.nasa.gov/3d-resources/saturn-titan/",
      },
    ],
  }),
  solarBody({
    id: "triton",
    name: "Triton",
    kind: "moon",
    system: "Neptune system",
    description:
      "Triton is Neptune's largest moon, likely a captured Kuiper Belt object with frosts, cantaloupe terrain, and a retrograde orbit.",
    stats: {
      diameterKm: 2707,
      orbitalPeriodDays: -5.877,
    },
    render: {
      family: "textured-planet",
      textureUrl: "/textures/triton.jpg",
      renderSourceLabel: "NASA/USGS global mosaic",
      renderSourceNote:
        "Triton uses a NASA/USGS Voyager-based global mosaic stitched from limited flyby imagery.",
    },
    facts: buildFactTable([
      ["Type", "Neptunian moon"],
      ["Diameter", "2,707 km"],
      ["Orbital period", "5.877 Earth days retrograde"],
      ["Surface", "Nitrogen frost and dark streaks"],
    ]),
    sources: [
      {
        label: "NASA - Neptune - Triton",
        url: "https://science.nasa.gov/3d-resources/neptune-triton/",
      },
    ],
  }),
  namedStar({
    id: "proxima-centauri",
    name: "Proxima Centauri",
    kind: "star",
    system: "Alpha Centauri system",
    aliases: ["alpha centauri c", "proxima"],
    description:
      "Proxima Centauri is the nearest known star to the Sun, a small active red dwarf with at least one known terrestrial-mass exoplanet.",
    stats: {
      spectralClass: "M5.5Ve",
      distanceLightYears: 4.2465,
      effectiveTemperatureK: 3042,
      diameterKm: 214000,
    },
    render: {
      family: "star",
      styleKey: "red-dwarf",
      baseColor: "#ff9c73",
      glowColor: "#ff6b42",
    },
    facts: buildFactTable([
      ["Type", "Red dwarf star"],
      ["Distance", "4.2465 light-years"],
      ["Spectral class", "M5.5Ve"],
      ["Estimated temperature", "3,042 K"],
    ]),
  }),
  namedStar({
    id: "alpha-centauri-a",
    name: "Alpha Centauri A",
    kind: "star",
    system: "Alpha Centauri system",
    aliases: ["rigil kentaurus", "alpha cen a"],
    description:
      "Alpha Centauri A is a nearby Sun-like star and one of the principal components of the closest stellar system beyond our own.",
    stats: {
      spectralClass: "G2V",
      distanceLightYears: 4.367,
      effectiveTemperatureK: 5790,
      diameterKm: 1700220,
    },
    render: {
      family: "star",
      styleKey: "sun-like-star",
      baseColor: "#ffe29d",
      glowColor: "#ffba6b",
    },
    facts: buildFactTable([
      ["Type", "Sun-like star"],
      ["Distance", "4.367 light-years"],
      ["Spectral class", "G2V"],
      ["Estimated temperature", "5,790 K"],
    ]),
  }),
  namedStar({
    id: "sirius-a",
    name: "Sirius A",
    kind: "star",
    system: "Canis Major",
    aliases: ["dog star", "alpha canis majoris"],
    description:
      "Sirius A is the brightest star in Earth's night sky, a hot white main-sequence star in the Sirius binary system.",
    stats: {
      spectralClass: "A0mA1 Va",
      distanceLightYears: 8.611,
      effectiveTemperatureK: 9940,
      diameterKm: 2371920,
    },
    render: {
      family: "star",
      styleKey: "blue-white-star",
      baseColor: "#d7e9ff",
      glowColor: "#8fbbff",
    },
    facts: buildFactTable([
      ["Type", "A-type main-sequence star"],
      ["Distance", "8.611 light-years"],
      ["Spectral class", "A0mA1 Va"],
      ["Estimated temperature", "9,940 K"],
    ]),
  }),
  namedStar({
    id: "vega",
    name: "Vega",
    kind: "star",
    system: "Lyra",
    aliases: ["alpha lyrae"],
    description:
      "Vega is a bright nearby A-type star and one of astronomy's standard photometric reference stars.",
    stats: {
      spectralClass: "A0V",
      distanceLightYears: 25.04,
      effectiveTemperatureK: 9602,
      diameterKm: 3196000,
    },
    render: {
      family: "star",
      styleKey: "blue-white-star",
      baseColor: "#dfeeff",
      glowColor: "#9bc2ff",
    },
    facts: buildFactTable([
      ["Type", "A-type main-sequence star"],
      ["Distance", "25.04 light-years"],
      ["Spectral class", "A0V"],
      ["Estimated temperature", "9,602 K"],
    ]),
  }),
  namedStar({
    id: "polaris",
    name: "Polaris",
    kind: "star",
    system: "Ursa Minor",
    aliases: ["north star", "alpha ursae minoris"],
    description:
      "Polaris is the present North Star, a luminous multiple-star system located near the north celestial pole.",
    stats: {
      spectralClass: "F7Ib",
      distanceLightYears: 433,
      effectiveTemperatureK: 6015,
      diameterKm: 64000000,
    },
    render: {
      family: "star",
      styleKey: "yellow-supergiant",
      baseColor: "#ffe6a6",
      glowColor: "#ffc06a",
    },
    facts: buildFactTable([
      ["Type", "Yellow supergiant"],
      ["Distance", "433 light-years"],
      ["Spectral class", "F7Ib"],
      ["Estimated temperature", "6,015 K"],
    ]),
  }),
  namedStar({
    id: "betelgeuse",
    name: "Betelgeuse",
    kind: "star",
    system: "Orion",
    aliases: ["alpha orionis"],
    description:
      "Betelgeuse is a red supergiant in Orion, huge and variable, and one of the most recognizable stellar beacons in the night sky.",
    stats: {
      spectralClass: "M1-M2 Ia-Iab",
      distanceLightYears: 548,
      effectiveTemperatureK: 3500,
      diameterKm: 1067000000,
    },
    render: {
      family: "star",
      styleKey: "red-supergiant",
      baseColor: "#ff9f75",
      glowColor: "#ff6a41",
    },
    facts: buildFactTable([
      ["Type", "Red supergiant"],
      ["Distance", "548 light-years"],
      ["Spectral class", "M1-M2 Ia-Iab"],
      ["Estimated temperature", "3,500 K"],
    ]),
  }),
  namedStar({
    id: "barnards-star",
    name: "Barnard's Star",
    kind: "star",
    system: "Ophiuchus",
    aliases: ["barnard star"],
    searchTerms: ["high proper motion star"],
    description:
      "Barnard's Star is a nearby red dwarf famous for its very large proper motion across Earth's sky, making it especially useful for time-based stellar playback.",
    stats: {
      spectralClass: "M4.0Ve",
      distanceLightYears: 5.96,
      effectiveTemperatureK: 3134,
      diameterKm: 274000,
    },
    render: {
      family: "star",
      styleKey: "red-dwarf",
      baseColor: "#ffb289",
      glowColor: "#ff6e4f",
    },
    facts: buildFactTable([
      ["Type", "Red dwarf star"],
      ["Distance", "5.96 light-years"],
      ["Spectral class", "M4.0Ve"],
      ["Notability", "Large proper motion"],
    ]),
  }),
  deepSkyObject({
    id: "sagittarius-a-star",
    name: "Sagittarius A*",
    kind: "black-hole",
    system: "Galactic Center",
    aliases: ["sgr a*", "milky way black hole"],
    description:
      "Sagittarius A* is the compact radio source associated with the Milky Way's central supermassive black hole.",
    stats: {
      massSolar: 4300000,
      distanceLightYears: 26673,
    },
    render: {
      family: "black-hole",
      baseColor: "#f4c56d",
    },
    facts: buildFactTable([
      ["Type", "Supermassive black hole"],
      ["Mass", "About 4.3 million Suns"],
      ["Distance", "26,673 light-years"],
      ["Location", "Milky Way galactic center"],
    ]),
    notes: ["The inspect view shows a scientific visualization, not a direct optical image."],
  }),
  deepSkyObject({
    id: "orion-nebula",
    name: "Orion Nebula",
    kind: "nebula",
    system: "Orion Molecular Cloud",
    aliases: ["m42", "ngc 1976"],
    searchTerms: ["star forming region"],
    description:
      "The Orion Nebula is a bright nearby stellar nursery where hot young stars illuminate and sculpt ionized gas and dust.",
    stats: {
      distanceLightYears: 1344,
      diameterLightYears: 24,
    },
    render: {
      family: "nebula",
      palette: ["#5ca8ff", "#72b9ff", "#f0c19d"],
    },
    facts: buildFactTable([
      ["Type", "Diffuse emission nebula"],
      ["Distance", "1,344 light-years"],
      ["Approximate span", "24 light-years"],
      ["Catalogs", "Messier 42 / NGC 1976"],
    ]),
  }),
  deepSkyObject({
    id: "lagoon-nebula",
    name: "Lagoon Nebula",
    kind: "nebula",
    system: "Sagittarius",
    aliases: ["m8", "ngc 6523"],
    description:
      "The Lagoon Nebula is a large emission nebula and star-forming complex in Sagittarius, rich in glowing hydrogen and dark dust lanes.",
    stats: {
      distanceLightYears: 4077,
      diameterLightYears: 110,
    },
    render: {
      family: "nebula",
      palette: ["#6aa8ff", "#e7b293", "#ffd9b3"],
    },
    facts: buildFactTable([
      ["Type", "Emission nebula"],
      ["Distance", "4,077 light-years"],
      ["Approximate span", "110 light-years"],
      ["Catalogs", "Messier 8 / NGC 6523"],
    ]),
  }),
  deepSkyObject({
    id: "eagle-nebula",
    name: "Eagle Nebula",
    kind: "nebula",
    system: "Serpens",
    aliases: ["m16", "ngc 6611", "pillars of creation"],
    description:
      "The Eagle Nebula is an active star-forming region containing dense dusty structures made famous by the Pillars of Creation.",
    stats: {
      distanceLightYears: 5700,
      diameterLightYears: 70,
    },
    render: {
      family: "nebula",
      palette: ["#b9d4ff", "#caa57b", "#f2d6a1"],
    },
    facts: buildFactTable([
      ["Type", "Emission nebula and open cluster"],
      ["Distance", "5,700 light-years"],
      ["Approximate span", "70 light-years"],
      ["Catalogs", "Messier 16 / NGC 6611"],
    ]),
  }),
  deepSkyObject({
    id: "pleiades",
    name: "Pleiades",
    kind: "cluster",
    system: "Taurus",
    aliases: ["m45", "seven sisters"],
    description:
      "The Pleiades is a nearby young open cluster whose hot blue stars still reflect dust from the cloud through which it is passing.",
    stats: {
      distanceLightYears: 444,
      diameterLightYears: 17.5,
    },
    render: {
      family: "cluster",
      baseColor: "#cfe3ff",
    },
    facts: buildFactTable([
      ["Type", "Open cluster"],
      ["Distance", "444 light-years"],
      ["Approximate span", "17.5 light-years"],
      ["Catalog", "Messier 45"],
    ]),
  }),
  deepSkyObject({
    id: "omega-centauri",
    name: "Omega Centauri",
    kind: "cluster",
    system: "Centaurus",
    aliases: ["ngc 5139"],
    description:
      "Omega Centauri is the Milky Way's largest globular cluster, containing millions of old stars packed into a dense stellar halo system.",
    stats: {
      distanceLightYears: 15800,
      diameterLightYears: 150,
    },
    render: {
      family: "cluster",
      baseColor: "#f0ddb0",
    },
    facts: buildFactTable([
      ["Type", "Globular cluster"],
      ["Distance", "15,800 light-years"],
      ["Approximate span", "150 light-years"],
      ["Catalog", "NGC 5139"],
    ]),
  }),
  galaxy({
    id: "andromeda-galaxy",
    name: "Andromeda Galaxy",
    kind: "galaxy",
    system: "Local Group",
    aliases: ["m31", "messier 31", "ngc 224"],
    searchTerms: ["andromeda", "m31", "local group", "spiral galaxy"],
    description:
      "The Andromeda Galaxy is the nearest major spiral galaxy to the Milky Way and a major member of the Local Group.",
    distanceMethod: "Direct nearby-galaxy distance rounded from NASA/Hubble public facts, not a redshift estimate.",
    extragalactic: {
      raDeg: 10.6847083,
      decDeg: 41.26875,
      distanceMillionLightYears: 2.5,
      distanceMethod: "Direct nearby-galaxy distance rounded from NASA/Hubble public facts.",
    },
    stats: {
      distanceMillionLightYears: 2.5,
      diameterLightYears: 220000,
    },
    render: {
      family: "galaxy",
      baseColor: "#dce6ff",
      styleKey: "spiral",
      renderSourceLabel: "Catalog-backed galaxy visualization",
      renderSourceNote:
        "The marker position and facts are sourced. The 3D close-up is a controlled spiral-galaxy visualization, not a direct volumetric map.",
    },
    facts: buildFactTable([
      ["Type", "Spiral galaxy"],
      ["Distance", "About 2.5 million light-years"],
      ["Catalogs", "Messier 31 / NGC 224"],
      ["Group", "Local Group"],
    ]),
    notes: ["Nearby galaxies are rendered with compressed scale so they can coexist with the Milky Way scene."],
    sources: [
      {
        label: "NASA - Cool Andromeda",
        url: "https://science.nasa.gov/photojournal/cool-andromeda/",
      },
    ],
  }),
  galaxy({
    id: "triangulum-galaxy",
    name: "Triangulum Galaxy",
    kind: "galaxy",
    system: "Local Group",
    aliases: ["m33", "messier 33", "ngc 598"],
    searchTerms: ["triangulum", "m33", "local group", "spiral galaxy"],
    description:
      "The Triangulum Galaxy is a nearby spiral galaxy and a suspected gravitational companion of Andromeda.",
    distanceMethod: "Direct nearby-galaxy distance from NASA/Hubble public facts, not a redshift estimate.",
    extragalactic: {
      raDeg: 23.4620833,
      decDeg: 30.6601944,
      distanceMillionLightYears: 2.73,
      distanceMethod: "Direct nearby-galaxy distance from NASA/Hubble public facts.",
    },
    stats: {
      distanceMillionLightYears: 2.73,
      diameterLightYears: 60000,
    },
    render: {
      family: "galaxy",
      baseColor: "#d6e5ff",
      styleKey: "spiral",
      renderSourceLabel: "Catalog-backed galaxy visualization",
      renderSourceNote:
        "The marker position and facts are sourced. The close-up is a controlled spiral-galaxy visualization.",
    },
    facts: buildFactTable([
      ["Type", "Spiral galaxy"],
      ["Distance", "2.73 million light-years"],
      ["Catalogs", "Messier 33 / NGC 598"],
      ["Group", "Local Group"],
    ]),
    sources: [
      {
        label: "NASA Hubble - Triangulum Galaxy M33",
        url: "https://science.nasa.gov/asset/hubble/triangulum-galaxy-messier-33-m33/",
      },
    ],
  }),
  galaxy({
    id: "large-magellanic-cloud",
    name: "Large Magellanic Cloud",
    kind: "galaxy",
    system: "Milky Way satellite",
    aliases: ["lmc"],
    searchTerms: ["large magellanic cloud", "lmc", "satellite galaxy", "irregular galaxy"],
    description:
      "The Large Magellanic Cloud is a nearby irregular dwarf galaxy orbiting the Milky Way.",
    distanceMethod: "Direct nearby-galaxy distance rounded from NASA public facts, not a redshift estimate.",
    extragalactic: {
      raDeg: 80.89375,
      decDeg: -69.75611,
      distanceMillionLightYears: 0.16,
      distanceMethod: "Direct nearby-galaxy distance rounded from NASA public facts.",
    },
    stats: {
      distanceMillionLightYears: 0.16,
      diameterLightYears: 14000,
    },
    render: {
      family: "galaxy",
      baseColor: "#d9e7d2",
      styleKey: "irregular",
      renderSourceLabel: "Catalog-backed galaxy visualization",
      renderSourceNote:
        "The marker position and facts are sourced. The close-up is a controlled irregular-galaxy visualization.",
    },
    facts: buildFactTable([
      ["Type", "Irregular dwarf galaxy"],
      ["Distance", "About 160,000 light-years"],
      ["Role", "Milky Way satellite"],
      ["Constellation", "Dorado / Mensa"],
    ]),
    sources: [
      {
        label: "NASA Science - The Galaxy Next Door",
        url: "https://science.nasa.gov/earth/earth-observatory/the-galaxy-next-door/",
      },
    ],
  }),
  galaxy({
    id: "small-magellanic-cloud",
    name: "Small Magellanic Cloud",
    kind: "galaxy",
    system: "Milky Way satellite",
    aliases: ["smc", "ngc 292"],
    searchTerms: ["small magellanic cloud", "smc", "satellite galaxy", "dwarf galaxy"],
    description:
      "The Small Magellanic Cloud is a nearby dwarf galaxy and Milky Way satellite visible from the southern hemisphere.",
    distanceMethod: "Direct nearby-galaxy distance rounded from NASA/NED public facts, not a redshift estimate.",
    extragalactic: {
      raDeg: 13.18667,
      decDeg: -72.82861,
      distanceMillionLightYears: 0.2,
      distanceMethod: "Direct nearby-galaxy distance rounded from NASA/NED public facts.",
    },
    stats: {
      distanceMillionLightYears: 0.2,
      diameterLightYears: 7000,
    },
    render: {
      family: "galaxy",
      baseColor: "#d9e7d2",
      styleKey: "irregular",
      renderSourceLabel: "Catalog-backed galaxy visualization",
      renderSourceNote:
        "The marker position and facts are sourced. The close-up is a controlled irregular-galaxy visualization.",
    },
    facts: buildFactTable([
      ["Type", "Dwarf irregular galaxy"],
      ["Distance", "About 200,000 light-years"],
      ["Catalog", "NGC 292"],
      ["Role", "Milky Way satellite"],
    ]),
  }),
  galaxy({
    id: "whirlpool-galaxy",
    name: "Whirlpool Galaxy",
    kind: "galaxy",
    system: "Canes Venatici",
    aliases: ["m51", "messier 51", "ngc 5194"],
    searchTerms: ["whirlpool", "m51", "spiral galaxy", "interacting galaxy"],
    description:
      "The Whirlpool Galaxy is a face-on interacting spiral galaxy whose structure is visible in many telescope observations.",
    distanceMethod: "Catalog/literature distance rounded from NASA public facts.",
    extragalactic: {
      raDeg: 202.48417,
      decDeg: 47.23056,
      distanceMillionLightYears: 30,
      distanceMethod: "Catalog/literature distance rounded from NASA public facts.",
    },
    stats: {
      distanceMillionLightYears: 30,
      diameterLightYears: 76000,
    },
    render: {
      family: "galaxy",
      baseColor: "#dce6ff",
      styleKey: "spiral",
      renderSourceLabel: "Catalog-backed galaxy visualization",
      renderSourceNote:
        "The marker position and facts are sourced. The close-up is a controlled spiral-galaxy visualization.",
    },
    facts: buildFactTable([
      ["Type", "Interacting spiral galaxy"],
      ["Distance", "About 30 million light-years"],
      ["Catalogs", "Messier 51 / NGC 5194"],
      ["Constellation", "Canes Venatici"],
    ]),
    sources: [
      {
        label: "NASA Chandra - Whirlpool Galaxy",
        url: "https://www.nasa.gov/image-article/chandra-captures-galaxy-sparkling-x-rays/",
      },
    ],
  }),
  exoplanet({
    id: "proxima-centauri-b",
    name: "Proxima Centauri b",
    kind: "exoplanet",
    system: "Proxima Centauri system",
    aliases: ["proxima b"],
    description:
      "Proxima Centauri b is a terrestrial-mass exoplanet orbiting within the temperate zone of the nearest known star to the Sun.",
    stats: {
      meanDistanceAu: 0.0485,
      orbitalPeriodDays: 11.186,
    },
    render: {
      family: "unresolved-body",
      baseColor: "#788089",
      renderSourceLabel: "Appearance unresolved",
      renderSourceNote:
        "No direct image of this exoplanet's surface exists. It is shown as an unresolved body rather than a guessed landscape.",
    },
    facts: buildFactTable([
      ["Type", "Temperate exoplanet candidate"],
      ["Host star", "Proxima Centauri"],
      ["Orbital period", "11.186 days"],
      ["Orbital distance", "0.0485 AU"],
    ]),
  }),
  exoplanet({
    id: "trappist-1e",
    name: "TRAPPIST-1 e",
    kind: "exoplanet",
    system: "TRAPPIST-1 system",
    aliases: ["trappist 1e"],
    description:
      "TRAPPIST-1 e is one of the best-studied rocky exoplanets in the compact TRAPPIST-1 system and lies near the system's temperate zone.",
    stats: {
      meanDistanceAu: 0.02817,
      orbitalPeriodDays: 6.1,
    },
    render: {
      family: "unresolved-body",
      baseColor: "#7f858d",
      renderSourceLabel: "Appearance unresolved",
      renderSourceNote:
        "No direct image of this exoplanet's surface exists. It is shown as an unresolved body rather than a guessed landscape.",
    },
    facts: buildFactTable([
      ["Type", "Rocky exoplanet"],
      ["Host star", "TRAPPIST-1"],
      ["Orbital period", "6.1 days"],
      ["Orbital distance", "0.02817 AU"],
    ]),
  }),
  exoplanet({
    id: "kepler-186f",
    name: "Kepler-186 f",
    kind: "exoplanet",
    system: "Kepler-186 system",
    aliases: ["kepler 186f"],
    description:
      "Kepler-186 f is an Earth-size exoplanet orbiting a red dwarf and was one of the earliest such planets found near its star's habitable zone.",
    stats: {
      meanDistanceAu: 0.432,
      orbitalPeriodDays: 129.9,
    },
    render: {
      family: "unresolved-body",
      baseColor: "#7b8086",
      renderSourceLabel: "Appearance unresolved",
      renderSourceNote:
        "No direct image of this exoplanet's surface exists. It is shown as an unresolved body rather than a guessed landscape.",
    },
    facts: buildFactTable([
      ["Type", "Earth-size exoplanet"],
      ["Host star", "Kepler-186"],
      ["Orbital period", "129.9 days"],
      ["Orbital distance", "0.432 AU"],
    ]),
  }),
];

export const catalogById = Object.fromEntries(catalogEntries.map((entry) => [entry.id, entry]));
