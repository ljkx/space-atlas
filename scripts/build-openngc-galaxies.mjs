import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const H0_KM_S_MPC = 70;
const C_KM_S = 299792.458;
const MLY_PER_MPC = 3.261563777;
const MIN_HUBBLE_FLOW_REDSHIFT = 0.003;

function finite(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseRaHours(value) {
  const [hours, minutes, seconds] = value.split(":").map(Number);
  if (![hours, minutes, seconds].every(Number.isFinite)) {
    return null;
  }

  return (hours + minutes / 60 + seconds / 3600) * 15;
}

function parseDecDegrees(value) {
  const match = value.match(/^([+-]?)(\d+):(\d+):(\d+(?:\.\d+)?)$/);
  if (!match) {
    return null;
  }

  const sign = match[1] === "-" ? -1 : 1;
  const deg = Number(match[2]);
  const min = Number(match[3]);
  const sec = Number(match[4]);

  if (![deg, min, sec].every(Number.isFinite)) {
    return null;
  }

  return sign * (deg + min / 60 + sec / 3600);
}

function classifyHubble(hubble) {
  const value = (hubble || "").toLowerCase();
  if (value.startsWith("e") || value.includes("s0")) {
    return "elliptical/lenticular";
  }

  if (value.includes("irr") || value.includes("im")) {
    return "irregular";
  }

  if (value.includes("s")) {
    return "spiral";
  }

  return "galaxy";
}

function primaryName(row) {
  const common = row["Common names"]?.split(",").map((entry) => entry.trim()).filter(Boolean)[0];
  if (common) {
    return common;
  }

  if (row.M) {
    return `M ${Number(row.M)} / ${row.Name}`;
  }

  return row.Name;
}

function aliases(row) {
  return [row.Name, row.M ? `M ${Number(row.M)}` : null, ...(row.Identifiers || "").split(",").slice(0, 4)]
    .map((entry) => entry && entry.trim())
    .filter(Boolean);
}

function parseOpenNgcCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  const headers = lines[0].split(";");

  return lines.slice(1).map((line) => Object.fromEntries(line.split(";").map((value, index) => [headers[index], value])));
}

export function buildOpenNgcGalaxyLayer(csvText) {
  return parseOpenNgcCsv(csvText)
    .filter((row) => row.Type === "G")
    .map((row) => {
      const raDeg = parseRaHours(row.RA);
      const decDeg = parseDecDegrees(row.Dec);
      const redshift = finite(row.Redshift);
      const radialVelocityKmS = finite(row.RadVel);

      if (!Number.isFinite(raDeg) || !Number.isFinite(decDeg) || !Number.isFinite(redshift) || redshift < MIN_HUBBLE_FLOW_REDSHIFT) {
        return null;
      }

      const distanceMpc = (redshift * C_KM_S) / H0_KM_S_MPC;
      const bMag = finite(row["B-Mag"]);
      const vMag = finite(row["V-Mag"]);
      const kMag = finite(row["K-Mag"]);
      const magnitude = vMag !== null && vMag < 90 ? vMag : bMag !== null && bMag < 90 ? bMag : kMag;

      return {
        id: `openngc-${row.Name.toLowerCase()}`,
        catalogName: row.Name,
        name: primaryName(row),
        aliases: aliases(row),
        constellation: row.Const || null,
        raDeg: Number(raDeg.toFixed(7)),
        decDeg: Number(decDeg.toFixed(7)),
        redshift: Number(redshift.toFixed(7)),
        radialVelocityKmS: radialVelocityKmS !== null ? Math.round(radialVelocityKmS) : null,
        distanceMpc: Number(distanceMpc.toFixed(3)),
        distanceMillionLightYears: Number((distanceMpc * MLY_PER_MPC).toFixed(2)),
        distanceMethod:
          "Hubble-law distance from catalog redshift, H0=70 km/s/Mpc; local-velocity-dominated galaxies are excluded from this generated layer",
        hubbleType: row.Hubble || null,
        morphology: classifyHubble(row.Hubble),
        majorAxisArcmin: finite(row.MajAx),
        minorAxisArcmin: finite(row.MinAx),
        magnitude,
        source: "OpenNGC; source columns trace NED/HyperLEDA/SIMBAD/HEASARC where available",
      };
    })
    .filter(Boolean)
    .sort((left, right) => {
      const leftMag = Number.isFinite(left.magnitude) ? left.magnitude : 99;
      const rightMag = Number.isFinite(right.magnitude) ? right.magnitude : 99;
      return leftMag - rightMag;
    });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const input = process.argv[2] ?? path.join(process.cwd(), "NGC.csv");
  const output = process.argv[3] ?? path.join(process.cwd(), "public", "data", "openngc-galaxies.json");
  const galaxies = buildOpenNgcGalaxyLayer(fs.readFileSync(input, "utf8"));

  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `${JSON.stringify(galaxies, null, 2)}\n`);
  console.log(`Wrote ${galaxies.length} Hubble-flow galaxies to ${output}`);
}
