import { KM_PER_AU } from "astronomy-engine";
import { buildHorizonsVectorUrl } from "./provenance";

function firstVectorBlock(resultText) {
  const match = resultText?.match(/\$\$SOE([\s\S]*?)\$\$EOE/);
  return match?.[1] ?? "";
}

export function parseHorizonsVectorPayload(payload) {
  const resultText = typeof payload === "string" ? payload : payload?.result;
  const block = firstVectorBlock(resultText);
  const vectorMatch = block.match(
    /X\s*=\s*([+-]?\d+(?:\.\d+)?E[+-]?\d+)\s+Y\s*=\s*([+-]?\d+(?:\.\d+)?E[+-]?\d+)\s+Z\s*=\s*([+-]?\d+(?:\.\d+)?E[+-]?\d+)/i,
  );

  if (!vectorMatch) {
    throw new Error("Horizons vector block was not found in the response.");
  }

  return {
    x: Number(vectorMatch[1]),
    y: Number(vectorMatch[2]),
    z: Number(vectorMatch[3]),
    signature: payload?.signature ?? null,
  };
}

export function compareHorizonsVector(localVector, horizonsVector) {
  if (!localVector || !horizonsVector) {
    return null;
  }

  const dx = localVector.x - horizonsVector.x;
  const dy = localVector.y - horizonsVector.y;
  const dz = localVector.z - horizonsVector.z;
  const deltaAu = Math.hypot(dx, dy, dz);

  return {
    deltaAu,
    deltaKm: deltaAu * KM_PER_AU,
  };
}

export async function validateAgainstHorizons(object, simulationTime, localVector) {
  const url = buildHorizonsVectorUrl(object, simulationTime, "json");

  if (!url) {
    throw new Error("NASA/JPL Horizons does not have a validation target for this object.");
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Horizons request failed with HTTP ${response.status}.`);
  }

  const payload = await response.json();

  if (payload.error) {
    throw new Error(payload.error);
  }

  const horizonsVector = parseHorizonsVectorPayload(payload);
  return {
    url,
    horizonsVector,
    comparison: compareHorizonsVector(localVector, horizonsVector),
  };
}
