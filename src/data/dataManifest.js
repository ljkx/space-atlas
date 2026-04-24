export const dataManifestEntries = [
  {
    id: "atlas-catalog",
    label: "Space Atlas curated object catalog",
    category: "facts",
    authority: "NASA, SIMBAD, ESA Gaia, NASA Exoplanet Archive",
    scope: "Names, aliases, physical facts, links, and object caveats used by the local app catalog.",
    url: "/data/data-manifest.json",
  },
  {
    id: "openngc-galaxies",
    label: "OpenNGC Hubble-flow galaxy layer",
    category: "catalog-position",
    authority: "OpenNGC; NED, HyperLEDA, SIMBAD, HEASARC",
    scope:
      "Rendered extragalactic objects with J2000 RA/Dec and catalog redshift-derived Hubble-flow distances. Local-velocity-dominated galaxies are excluded from this generated layer.",
    url: "https://github.com/mattiaverga/OpenNGC",
  },
  {
    id: "nasa-fact-sheets",
    label: "NASA planetary facts",
    category: "facts",
    authority: "NASA NSSDC and NASA Solar System Exploration",
    scope: "Solar-system diameters, mean distances, rotation periods, and object descriptions.",
    url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/",
  },
  {
    id: "astronomy-engine",
    label: "Astronomy Engine ephemerides",
    category: "computed-position",
    authority: "Astronomy Engine",
    scope: "Live heliocentric vectors, geocentric distances, illumination, and scene lighting directions.",
    url: "https://www.npmjs.com/package/astronomy-engine",
  },
  {
    id: "jpl-horizons",
    label: "NASA/JPL Horizons validation",
    category: "external-validation",
    authority: "NASA/JPL Solar System Dynamics",
    scope: "On-demand vector validation queries for supported solar-system bodies.",
    url: "https://ssd-api.jpl.nasa.gov/doc/horizons.html",
  },
  {
    id: "gaia-dr3-local",
    label: "Gaia DR3 nearby star sample",
    category: "catalog-position",
    authority: "ESA Gaia",
    scope: "Nearby star positions, parallaxes, proper motions, colors, and magnitudes rendered in the galaxy view.",
    url: "https://www.cosmos.esa.int/web/gaia-users/archive/programmatic-access",
  },
  {
    id: "simbad-spatial",
    label: "SIMBAD spatial markers",
    category: "catalog-position",
    authority: "CDS SIMBAD",
    scope: "Galactic coordinates for named stars and deep-sky objects when distance is also available.",
    url: "https://simbad.cds.unistra.fr/simbad/",
  },
  {
    id: "nasa-textures",
    label: "NASA mission textures",
    category: "observed-rendering",
    authority: "NASA and NASA/USGS mission products",
    scope: "Observed global maps for worlds where a real full-globe texture is available in this build.",
    url: "https://science.nasa.gov/3d-resources/",
  },
  {
    id: "nasa-blue-marble",
    label: "NASA Blue Marble",
    category: "observed-rendering",
    authority: "NASA Earth Observatory",
    scope: "Visible-light Earth texture used for the Earth inspect model.",
    url: "https://earthobservatory.nasa.gov/features/BlueMarble/BlueMarble_2002.php",
  },
  {
    id: "nasa-exoplanet-archive",
    label: "NASA Exoplanet Archive",
    category: "facts",
    authority: "NASA/IPAC",
    scope: "Exoplanet names, orbital periods, and host-system facts. Exoplanet appearances remain unresolved.",
    url: "https://exoplanetarchive.ipac.caltech.edu/",
  },
];

export function getManifestEntriesForObject(object) {
  const ids = new Set(["atlas-catalog"]);

  if (object.astronomyBody) {
    ids.add("nasa-fact-sheets");
    ids.add("astronomy-engine");
    ids.add("jpl-horizons");
  }

  if (object.category === "gaia-star") {
    ids.add("gaia-dr3-local");
  }

  if (object.spatial || object.category === "named-star" || object.category === "deep-sky") {
    ids.add("simbad-spatial");
  }

  if (object.category === "galaxy" || object.category === "catalog-galaxy") {
    ids.add("openngc-galaxies");
  }

  if (object.category === "exoplanet") {
    ids.add("nasa-exoplanet-archive");
  }

  if (object.render?.textureUrl) {
    ids.add(object.id === "earth" ? "nasa-blue-marble" : "nasa-textures");
  }

  return dataManifestEntries.filter((entry) => ids.has(entry.id));
}
