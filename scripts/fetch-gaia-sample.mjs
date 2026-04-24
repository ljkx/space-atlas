import fs from "node:fs/promises";
import path from "node:path";

const outputPath = path.resolve("public/data/gaia-nearby.json");
const endpoint = "https://gea.esac.esa.int/tap-server/tap/sync";

const query = `
SELECT TOP 4000
  source_id,
  ra,
  dec,
  parallax,
  pmra,
  pmdec,
  radial_velocity,
  ref_epoch,
  phot_g_mean_mag,
  bp_rp
FROM gaiadr3.gaia_source
WHERE parallax IS NOT NULL
  AND parallax >= 10
  AND phot_g_mean_mag <= 12
  AND bp_rp IS NOT NULL
ORDER BY phot_g_mean_mag ASC
`;

const equatorialToGalacticMatrix = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];

function multiplyMatrixAndVector(matrix, vector) {
  return matrix.map((row) => row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2]);
}

function toGalacticCartesian(raDeg, decDeg, parallaxMas) {
  const ra = (raDeg * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  const distancePc = 1000 / parallaxMas;
  const equatorial = [
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
  ];
  const [gx, gy, gz] = multiplyMatrixAndVector(equatorialToGalacticMatrix, equatorial);

  return {
    distancePc,
    x: Number((gx * distancePc).toFixed(4)),
    y: Number((gz * distancePc).toFixed(4)),
    z: Number((gy * distancePc).toFixed(4)),
  };
}

function normalize(value, min, max) {
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

function bpRpToRgb(bpRp) {
  const t = normalize(bpRp, -0.5, 3);

  const blue = [140, 180, 255];
  const white = [255, 244, 234];
  const amber = [255, 210, 145];
  const red = [255, 156, 120];

  if (t < 0.33) {
    const local = t / 0.33;
    return blue.map((channel, index) => Math.round(channel + (white[index] - channel) * local));
  }

  if (t < 0.66) {
    const local = (t - 0.33) / 0.33;
    return white.map((channel, index) => Math.round(channel + (amber[index] - channel) * local));
  }

  const local = (t - 0.66) / 0.34;
  return amber.map((channel, index) => Math.round(channel + (red[index] - channel) * local));
}

function magnitudeToSize(magnitude) {
  const normalized = normalize(12 - magnitude, 0, 10);
  return Number((0.04 + normalized * 0.1).toFixed(4));
}

async function fetchGaiaSample() {
  const body = new URLSearchParams({
    REQUEST: "doQuery",
    LANG: "ADQL",
    FORMAT: "json",
    QUERY: query,
  });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
    },
    body,
  });

  if (!response.ok) {
    throw new Error(`Gaia query failed with ${response.status}`);
  }

  const payload = await response.json();
  const data = payload.data.map(([sourceId, ra, dec, parallax, pmra, pmdec, radialVelocity, refEpoch, gMag, bpRp]) => {
    const position = toGalacticCartesian(ra, dec, parallax);
    const [r, g, b] = bpRpToRgb(bpRp);

    return {
      id: String(sourceId),
      ra: Number(ra.toFixed(6)),
      dec: Number(dec.toFixed(6)),
      parallax: Number(parallax.toFixed(6)),
      pmra: pmra !== null ? Number(pmra.toFixed(6)) : null,
      pmdec: pmdec !== null ? Number(pmdec.toFixed(6)) : null,
      radialVelocityKmS: radialVelocity !== null ? Number(radialVelocity.toFixed(4)) : null,
      refEpoch: refEpoch !== null ? Number(refEpoch.toFixed(2)) : 2016,
      distancePc: Number(position.distancePc.toFixed(4)),
      gMag: Number(gMag.toFixed(4)),
      bpRp: Number(bpRp.toFixed(4)),
      x: position.x,
      y: position.y,
      z: position.z,
      size: magnitudeToSize(gMag),
      color: `rgb(${r}, ${g}, ${b})`,
    };
  });

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`);

  console.log(`Wrote ${data.length} Gaia stars to ${outputPath}`);
}

fetchGaiaSample().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
