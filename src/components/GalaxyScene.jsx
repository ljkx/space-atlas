import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdditiveBlending, CanvasTexture, Color, Euler, Vector3 } from "three";

const defaultLayers = {
  dataIntegrity: true,
  galaxyModel: true,
  gaiaStars: true,
  namedMarkers: true,
  solarOrbits: true,
  openNgcGalaxies: true,
  backgroundStars: true,
  coordinateGrid: false,
  orbitScale: "readable",
  cosmicScale: "compressed",
  sourceFilter: "all",
  renderQuality: "balanced",
};

const galaxyGroupRotation = [0.34, 0, -0.18];
const galaxyGroupEuler = new Euler(...galaxyGroupRotation);

const renderQualitySettings = {
  performance: {
    dpr: [1, 1],
    backgroundStars: 2600,
  },
  balanced: {
    dpr: [1, 1.5],
    backgroundStars: 6000,
  },
  high: {
    dpr: [1, 2],
    backgroundStars: 11000,
  },
};

function bpColorToThree(colorValue) {
  return new Color(colorValue);
}

function createSeededRandom(seed) {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(random, options) {
  const totalWeight = options.reduce((sum, option) => sum + option.weight, 0);
  let cursor = random() * totalWeight;

  for (const option of options) {
    cursor -= option.weight;
    if (cursor <= 0) {
      return option;
    }
  }

  return options[options.length - 1];
}

function createPointSpriteTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 3, 64, 64, 64);

  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.22, "rgba(255,255,255,0.98)");
  gradient.addColorStop(0.7, "rgba(255,255,255,0.32)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");

  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createGalaxySpriteTexture(morphology) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const context = canvas.getContext("2d");
  const center = 80;
  const coreGradient = context.createRadialGradient(center, center, 2, center, center, 64);

  context.clearRect(0, 0, 160, 160);

  if (morphology === "spiral") {
    for (let arm = 0; arm < 2; arm += 1) {
      context.beginPath();
      for (let step = 0; step < 86; step += 1) {
        const radius = 7 + step * 0.7;
        const angle = arm * Math.PI + step * 0.16;
        const x = center + Math.cos(angle) * radius;
        const y = center + Math.sin(angle) * radius * 0.58;

        if (step === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      }
      context.strokeStyle = "rgba(255,255,255,0.52)";
      context.lineWidth = 7;
      context.stroke();
    }
  } else if (morphology === "irregular") {
    for (let blob = 0; blob < 9; blob += 1) {
      const angle = blob * 1.91;
      const radius = 10 + ((blob * 17) % 38);
      const x = center + Math.cos(angle) * radius;
      const y = center + Math.sin(angle) * radius * 0.72;
      const blobGradient = context.createRadialGradient(x, y, 2, x, y, 26);
      blobGradient.addColorStop(0, "rgba(255,255,255,0.56)");
      blobGradient.addColorStop(1, "rgba(255,255,255,0)");
      context.fillStyle = blobGradient;
      context.fillRect(0, 0, 160, 160);
    }
  } else {
    context.save();
    context.translate(center, center);
    context.scale(1.25, 0.68);
    const diskGradient = context.createRadialGradient(0, 0, 3, 0, 0, 58);
    diskGradient.addColorStop(0, "rgba(255,255,255,0.78)");
    diskGradient.addColorStop(0.52, "rgba(255,255,255,0.28)");
    diskGradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = diskGradient;
    context.fillRect(-80, -80, 160, 160);
    context.restore();
  }

  coreGradient.addColorStop(0, "rgba(255,255,255,0.96)");
  coreGradient.addColorStop(0.28, "rgba(255,255,255,0.58)");
  coreGradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = coreGradient;
  context.fillRect(0, 0, 160, 160);

  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function applyMilkyWayRotation(position) {
  return new Vector3(position[0], position[1], position[2]).applyEuler(galaxyGroupEuler).toArray();
}

function scenePositionFromEquatorial(extragalactic, scaleMode = "compressed") {
  const ra = ((extragalactic.raDeg ?? 0) * Math.PI) / 180;
  const dec = ((extragalactic.decDeg ?? 0) * Math.PI) / 180;
  const distance = Math.max(0.001, extragalactic.distanceMillionLightYears ?? 1);
  const radius =
    scaleMode === "wide"
      ? 34 + Math.cbrt(distance) * 4.8
      : scaleMode === "local"
        ? 31 + Math.log1p(distance) * 9.5
        : 34 + Math.log10(1 + distance) * 13.2;

  return [
    Math.cos(dec) * Math.cos(ra) * radius,
    Math.sin(dec) * radius,
    Math.cos(dec) * Math.sin(ra) * radius,
  ];
}

function morphologyColor(morphology) {
  if (morphology === "spiral") {
    return new Color("#d8e4ff");
  }

  if (morphology === "irregular") {
    return new Color("#d9efd2");
  }

  if (morphology === "elliptical/lenticular") {
    return new Color("#efd2a5");
  }

  return new Color("#dde0ff");
}

function formatDistanceMly(value) {
  if (!Number.isFinite(value)) {
    return "distance unknown";
  }

  return value < 1 ? `${Math.round(value * 1000).toLocaleString()} thousand ly` : `${value.toLocaleString()} million ly`;
}

function writeBulgePoint(random, stride, positions, colors, thickness, palette) {
  const radius = Math.pow(random(), 0.42) * 5.2;
  const angle = random() * Math.PI * 2;
  const y = (random() - 0.5) * thickness * 0.9;
  const color = palette.bulge.clone().lerp(palette.core, random() * 0.45);

  positions[stride] = Math.cos(angle) * radius;
  positions[stride + 1] = y;
  positions[stride + 2] = Math.sin(angle) * radius;

  colors[stride] = color.r;
  colors[stride + 1] = color.g;
  colors[stride + 2] = color.b;
}

function writeBarPoint(random, stride, positions, colors, thickness, palette) {
  const barAngle = 0.48;
  const extent = (random() - 0.5) * 8.8;
  const lateral = (random() - 0.5) * 1.2;
  const y = (random() - 0.5) * thickness * 0.45;
  const cosBar = Math.cos(barAngle);
  const sinBar = Math.sin(barAngle);
  const x = extent * cosBar - lateral * sinBar;
  const z = extent * sinBar + lateral * cosBar;
  const color = palette.bar.clone().lerp(palette.bulge, random() * 0.3);

  positions[stride] = x;
  positions[stride + 1] = y;
  positions[stride + 2] = z;

  colors[stride] = color.r;
  colors[stride + 1] = color.g;
  colors[stride + 2] = color.b;
}

function writeArmPoint(component, random, stride, positions, colors, thickness, palette) {
  const radius = component.radiusMin + Math.pow(random(), component.radiusExponent) * (component.radiusMax - component.radiusMin);
  const spread = component.spread ?? 0.34;
  const angle = component.phase + radius * component.pitch + (random() - 0.5) * spread;
  const radialOffset = (random() - 0.5) * component.width;
  const x = Math.cos(angle) * (radius + radialOffset);
  const z = Math.sin(angle) * (radius + radialOffset);
  const y = (random() - 0.5) * thickness * component.verticalScale * Math.max(0.08, 1 - radius / 30);
  const color = component.color.clone().lerp(palette.hot, random() * component.hotBlend);

  positions[stride] = x;
  positions[stride + 1] = y;
  positions[stride + 2] = z;

  colors[stride] = color.r;
  colors[stride + 1] = color.g;
  colors[stride + 2] = color.b;
}

function generateMilkyWayModel(count, thickness) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const random = createSeededRandom(1827 + count * 17 + Math.round(thickness * 100));
  const palette = {
    bulge: new Color("#ffd8ad"),
    core: new Color("#ffb26e"),
    bar: new Color("#ffd4a7"),
    major: new Color("#cfe1ff"),
    minor: new Color("#bcd6ff"),
    spur: new Color("#efe5c8"),
    hot: new Color("#f7fbff"),
  };

  const components = [
    { type: "bulge", weight: 0.22 },
    { type: "bar", weight: 0.12 },
    {
      type: "arm",
      weight: 0.22,
      phase: 0.44,
      pitch: 0.315,
      radiusMin: 3.8,
      radiusMax: 28,
      radiusExponent: 0.72,
      width: 1.35,
      verticalScale: 0.48,
      hotBlend: 0.42,
      color: palette.major,
    },
    {
      type: "arm",
      weight: 0.22,
      phase: Math.PI + 0.44,
      pitch: 0.315,
      radiusMin: 3.8,
      radiusMax: 28,
      radiusExponent: 0.72,
      width: 1.35,
      verticalScale: 0.48,
      hotBlend: 0.42,
      color: palette.major,
    },
    {
      type: "arm",
      weight: 0.1,
      phase: 1.82,
      pitch: 0.292,
      radiusMin: 5.5,
      radiusMax: 25,
      radiusExponent: 0.78,
      width: 1.05,
      verticalScale: 0.4,
      hotBlend: 0.28,
      color: palette.minor,
    },
    {
      type: "arm",
      weight: 0.08,
      phase: Math.PI + 1.82,
      pitch: 0.292,
      radiusMin: 5.5,
      radiusMax: 25,
      radiusExponent: 0.78,
      width: 1.05,
      verticalScale: 0.4,
      hotBlend: 0.28,
      color: palette.minor,
    },
    {
      type: "arm",
      weight: 0.04,
      phase: -0.74,
      pitch: 0.218,
      radiusMin: 7.8,
      radiusMax: 15,
      radiusExponent: 0.88,
      width: 0.75,
      verticalScale: 0.28,
      hotBlend: 0.18,
      spread: 0.22,
      color: palette.spur,
    },
  ];

  for (let index = 0; index < count; index += 1) {
    const stride = index * 3;
    const component = pickWeighted(random, components);

    if (component.type === "bulge") {
      writeBulgePoint(random, stride, positions, colors, thickness, palette);
      continue;
    }

    if (component.type === "bar") {
      writeBarPoint(random, stride, positions, colors, thickness, palette);
      continue;
    }

    writeArmPoint(component, random, stride, positions, colors, thickness, palette);
  }

  return { positions, colors };
}

function MilkyWayBackdrop({ density, depth }) {
  const spriteTexture = useMemo(() => createPointSpriteTexture(), []);
  const cloud = useMemo(() => generateMilkyWayModel(density, 1.1 + depth * 0.05), [density, depth]);

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={cloud.positions.length / 3}
          array={cloud.positions}
          itemSize={3}
        />
        <bufferAttribute attach="attributes-color" count={cloud.colors.length / 3} array={cloud.colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={spriteTexture}
        alphaMap={spriteTexture}
        alphaTest={0.18}
        size={0.1}
        sizeAttenuation
        transparent
        opacity={0.9}
        vertexColors
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

function buildGaiaLayers(stars) {
  const buckets = [
    { id: "faint", size: 0.06, minStarSize: -Infinity, maxStarSize: 0.115 },
    { id: "mid", size: 0.085, minStarSize: 0.115, maxStarSize: 0.155 },
    { id: "bright", size: 0.11, minStarSize: 0.155, maxStarSize: Infinity },
  ];
  const scale = 0.12;

  return buckets
    .map((bucket) => {
      const filtered = stars.filter((star) => {
        const starSize = star.size ?? 0.12;
        return starSize > bucket.minStarSize && starSize <= bucket.maxStarSize;
      });
      const positions = new Float32Array(filtered.length * 3);
      const colors = new Float32Array(filtered.length * 3);

      filtered.forEach((star, index) => {
        const stride = index * 3;
        const color = bpColorToThree(star.color);
        positions[stride] = star.x * scale;
        positions[stride + 1] = star.y * scale;
        positions[stride + 2] = star.z * scale;
        colors[stride] = color.r;
        colors[stride + 1] = color.g;
        colors[stride + 2] = color.b;
      });

      return {
        ...bucket,
        stars: filtered,
        positions,
        colors,
      };
    })
    .filter((bucket) => bucket.positions.length > 0);
}

function GaiaRaycastTuning() {
  const { raycaster } = useThree();

  useEffect(() => {
    raycaster.params.Points.threshold = 0.18;
  }, [raycaster]);

  return null;
}

function GaiaNeighborhood({ onHover, onHoverEnd, onOpenGaiaStar, stars }) {
  const spriteTexture = useMemo(() => createPointSpriteTexture(), []);
  const layers = useMemo(() => buildGaiaLayers(stars), [stars]);

  return (
    <group>
      <GaiaRaycastTuning />
      {layers.map((layer) => (
        <points
          key={layer.id}
          frustumCulled={false}
          onClick={(event) => {
            const star = layer.stars[event.index];
            if (!star) {
              return;
            }

            event.stopPropagation();
            onOpenGaiaStar(star);
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
            onHoverEnd();
          }}
          onPointerOver={(event) => {
            const star = layer.stars[event.index];
            if (star) {
              const stride = event.index * 3;
              const position = applyMilkyWayRotation([
                layer.positions[stride],
                layer.positions[stride + 1],
                layer.positions[stride + 2],
              ]);

              onHover({
                title: `Gaia DR3 ${star.id}`,
                subtitle: `${Number.isFinite(star.distancePc) ? `${(star.distancePc * 3.26156).toFixed(1)} ly` : "distance unknown"} - catalog source`,
                badge: "Gaia",
                position,
              });
            }

            document.body.style.cursor = "pointer";
          }}
        >
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={layer.positions.length / 3}
              array={layer.positions}
              itemSize={3}
            />
            <bufferAttribute attach="attributes-color" count={layer.colors.length / 3} array={layer.colors} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={spriteTexture}
            alphaMap={spriteTexture}
            alphaTest={0.22}
            size={layer.size}
            sizeAttenuation
            transparent
            opacity={0.98}
            vertexColors
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </points>
      ))}
    </group>
  );
}

const orbitColors = {
  mercury: "#b7b2a8",
  venus: "#e0c188",
  earth: "#79a9ff",
  mars: "#d98255",
  jupiter: "#d9bd91",
  saturn: "#cdbb92",
  uranus: "#91d4db",
  neptune: "#6f93ee",
  pluto: "#ad9b92",
};

function mapOrbitPoint(point, scaleMode) {
  if (scaleMode === "scientific") {
    return [point.x * 0.42, point.y * 0.42, point.z * 0.42];
  }

  if (scaleMode === "local") {
    return [point.x * 0.18, point.y * 0.18, point.z * 0.18];
  }

  if (scaleMode === "solar") {
    return [point.x * 0.72, point.y * 0.72, point.z * 0.72];
  }

  const planarDistance = Math.hypot(point.x, point.z) || 1;
  const readableDistance = 0.72 + Math.log1p(planarDistance) * 3.65;
  const scale = readableDistance / planarDistance;
  return [point.x * scale, point.y * scale, point.z * scale];
}

function SolarSystemOrbitLayer({ onHover, onHoverEnd, onOpenSolarObject, paths, scaleMode, snapshot }) {
  return (
    <group>
      {paths.map((path) => {
        const positions = new Float32Array(path.points.flatMap((point) => mapOrbitPoint(point, scaleMode)));
        const currentPosition = snapshot[path.id]?.positionAu
          ? mapOrbitPoint(
              {
                x: snapshot[path.id].positionAu.x,
                y: snapshot[path.id].positionAu.z,
                z: snapshot[path.id].positionAu.y,
              },
              scaleMode,
            )
          : null;

        return (
          <group key={path.id}>
            <line>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
              </bufferGeometry>
              <lineBasicMaterial color={orbitColors[path.id] ?? "#8fb4ff"} transparent opacity={0.42} />
            </line>
            {currentPosition ? (
              <mesh
                position={currentPosition}
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenSolarObject(path.id);
                }}
                onPointerOut={() => {
                  document.body.style.cursor = "";
                  onHoverEnd();
                }}
                onPointerOver={() => {
                  onHover({
                    title: path.name,
                    subtitle: "live heliocentric position",
                    badge: "ephemeris",
                    position: currentPosition,
                  });
                  document.body.style.cursor = "pointer";
                }}
              >
                <sphereGeometry args={[path.id === "jupiter" || path.id === "saturn" ? 0.08 : 0.06, 18, 18]} />
                <meshBasicMaterial color={orbitColors[path.id] ?? "#8fb4ff"} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
}

function SunMarker({ dataIntegrity, onHover, onHoverEnd, onOpenSun }) {
  return (
    <group position={[0, 0, 0]}>
      <mesh
        onClick={onOpenSun}
        onPointerOut={() => {
          document.body.style.cursor = "";
          onHoverEnd();
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
          onHover({
            title: "Sun",
            subtitle: "Solar System barycentric reference",
            badge: dataIntegrity ? "ephemeris" : "star",
            position: [0, 0, 0],
          });
        }}
      >
        <sphereGeometry args={[0.35, 32, 32]} />
        <meshBasicMaterial color="#ffd584" />
      </mesh>
      <mesh scale={1.9}>
        <sphereGeometry args={[0.35, 24, 24]} />
        <meshBasicMaterial color="#ffbb66" transparent opacity={0.1} />
      </mesh>
    </group>
  );
}

function markerColor(kind) {
  if (kind === "cluster") {
    return "#cfe3ff";
  }

  if (kind === "nebula") {
    return "#9fd4ff";
  }

  if (kind === "black-hole") {
    return "#f2c476";
  }

  return "#ffd9a2";
}

function CatalogMarkerLayer({ markers, onHover, onHoverEnd, onOpenObject }) {
  const scale = 0.12;

  return (
    <group>
      {markers.map((marker) => {
        return (
          <group
            key={marker.id}
            position={[marker.scenePosition.x * scale, marker.scenePosition.y * scale, marker.scenePosition.z * scale]}
          >
            <mesh
              onClick={() => onOpenObject(marker)}
              onPointerEnter={() => {
                document.body.style.cursor = "pointer";
                onHover({
                  title: marker.name,
                  subtitle: `${formatDistanceMly((marker.distanceLightYears ?? 0) / 1_000_000)} - catalog position`,
                  badge: marker.kind.replace("-", " "),
                  position: applyMilkyWayRotation([
                    marker.scenePosition.x * scale,
                    marker.scenePosition.y * scale,
                    marker.scenePosition.z * scale,
                  ]),
                });
              }}
              onPointerLeave={() => {
                document.body.style.cursor = "";
                onHoverEnd();
              }}
            >
              <sphereGeometry args={[marker.kind === "cluster" ? 0.16 : 0.13, 20, 20]} />
              <meshBasicMaterial color={markerColor(marker.kind)} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function buildOpenNgcLayers(galaxies, cosmicScale) {
  const brightnessBuckets = [
    { id: "bright", size: 0.18, minMagnitude: -Infinity, maxMagnitude: 12.5 },
    { id: "mid", size: 0.12, minMagnitude: 12.5, maxMagnitude: 14.2 },
    { id: "faint", size: 0.078, minMagnitude: 14.2, maxMagnitude: Infinity },
  ];
  const morphologies = ["spiral", "elliptical/lenticular", "irregular", "galaxy"];
  const buckets = morphologies.flatMap((morphology) =>
    brightnessBuckets.map((bucket) => ({
      ...bucket,
      id: `${morphology}-${bucket.id}`,
      morphology,
    })),
  );

  return buckets
    .map((bucket) => {
      const filtered = galaxies.filter((galaxy) => {
        const magnitude = Number.isFinite(galaxy.magnitude) ? galaxy.magnitude : 16;
        const morphology = galaxy.morphology ?? "galaxy";
        const bucketMorphology =
          morphologies.includes(morphology) && morphology !== "galaxy" ? morphology : "galaxy";
        return bucketMorphology === bucket.morphology && magnitude > bucket.minMagnitude && magnitude <= bucket.maxMagnitude;
      });
      const positions = new Float32Array(filtered.length * 3);
      const colors = new Float32Array(filtered.length * 3);

      filtered.forEach((galaxy, index) => {
        const stride = index * 3;
        const position = scenePositionFromEquatorial(galaxy, cosmicScale);
        const color = morphologyColor(galaxy.morphology);
        const boost = clamp(1.15 - (galaxy.magnitude ?? 14) * 0.018, 0.72, 1.05);

        positions[stride] = position[0];
        positions[stride + 1] = position[1];
        positions[stride + 2] = position[2];
        colors[stride] = color.r * boost;
        colors[stride + 1] = color.g * boost;
        colors[stride + 2] = color.b * boost;
      });

      return {
        ...bucket,
        galaxies: filtered,
        positions,
        colors,
      };
    })
    .filter((bucket) => bucket.positions.length > 0);
}

function NotableGalaxyMarkers({ galaxies, onHover, onHoverEnd, onOpenObject, scaleMode }) {
  return (
    <group>
      {galaxies.map((galaxy) => {
        const position = scenePositionFromEquatorial(galaxy.extragalactic, scaleMode);
        const color = galaxy.render?.baseColor ?? "#dde4ff";

        return (
          <group key={galaxy.id} position={position}>
            <mesh
              onClick={(event) => {
                event.stopPropagation();
                onOpenObject(galaxy);
              }}
              onPointerOut={() => {
                document.body.style.cursor = "";
                onHoverEnd();
              }}
              onPointerOver={() => {
                document.body.style.cursor = "pointer";
                onHover({
                  title: galaxy.name,
                  subtitle: `${formatDistanceMly(galaxy.extragalactic.distanceMillionLightYears)} - sourced galaxy`,
                  badge: "galaxy",
                  position,
                });
              }}
            >
              <sphereGeometry args={[galaxy.id.includes("magellanic") ? 0.2 : 0.24, 24, 24]} />
              <meshBasicMaterial color={color} />
            </mesh>
            <mesh scale={2.8}>
              <sphereGeometry args={[0.24, 24, 24]} />
              <meshBasicMaterial color={color} transparent opacity={0.08} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function OpenNgcGalaxyLayer({ galaxies, onHover, onHoverEnd, onOpenCatalogGalaxy, scaleMode }) {
  const layers = useMemo(() => buildOpenNgcLayers(galaxies, scaleMode), [galaxies, scaleMode]);
  const spriteTextures = useMemo(
    () => ({
      "elliptical/lenticular": createGalaxySpriteTexture("elliptical/lenticular"),
      galaxy: createGalaxySpriteTexture("galaxy"),
      irregular: createGalaxySpriteTexture("irregular"),
      spiral: createGalaxySpriteTexture("spiral"),
    }),
    [],
  );

  return (
    <group>
      {layers.map((layer) => (
        <points
          key={layer.id}
          frustumCulled={false}
          onClick={(event) => {
            const galaxy = layer.galaxies[event.index];
            if (!galaxy) {
              return;
            }

            event.stopPropagation();
            onOpenCatalogGalaxy(galaxy);
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
            onHoverEnd();
          }}
          onPointerOver={(event) => {
            const galaxy = layer.galaxies[event.index];
            if (!galaxy) {
              return;
            }

            const stride = event.index * 3;

            document.body.style.cursor = "pointer";
            onHover({
              title: galaxy.name,
              subtitle: `${formatDistanceMly(galaxy.distanceMillionLightYears)} - ${galaxy.morphology}`,
              badge: "OpenNGC",
              position: [layer.positions[stride], layer.positions[stride + 1], layer.positions[stride + 2]],
            });
          }}
        >
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={layer.positions.length / 3} array={layer.positions} itemSize={3} />
            <bufferAttribute attach="attributes-color" count={layer.colors.length / 3} array={layer.colors} itemSize={3} />
          </bufferGeometry>
          <pointsMaterial
            map={spriteTextures[layer.morphology] ?? spriteTextures.galaxy}
            alphaMap={spriteTextures[layer.morphology] ?? spriteTextures.galaxy}
            alphaTest={0.18}
            size={layer.size}
            sizeAttenuation
            transparent
            opacity={0.88}
            vertexColors
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </points>
      ))}
    </group>
  );
}

function buildCoordinateGrid(radius = 70) {
  const segments = [];
  const steps = 144;
  const latitudeRings = [-60, -30, 0, 30, 60];
  const longitudeMeridians = Array.from({ length: 12 }, (_, index) => index * 30);

  for (const latitudeDeg of latitudeRings) {
    const latitude = (latitudeDeg * Math.PI) / 180;
    const ringRadius = Math.cos(latitude) * radius;
    const y = Math.sin(latitude) * radius;
    const positions = [];

    for (let step = 0; step <= steps; step += 1) {
      const angle = (step / steps) * Math.PI * 2;
      positions.push(Math.cos(angle) * ringRadius, y, Math.sin(angle) * ringRadius);
    }

    segments.push({ id: `lat-${latitudeDeg}`, positions: new Float32Array(positions) });
  }

  for (const longitudeDeg of longitudeMeridians) {
    const longitude = (longitudeDeg * Math.PI) / 180;
    const positions = [];

    for (let step = 0; step <= steps; step += 1) {
      const latitude = -Math.PI / 2 + (step / steps) * Math.PI;
      positions.push(
        Math.cos(latitude) * Math.cos(longitude) * radius,
        Math.sin(latitude) * radius,
        Math.cos(latitude) * Math.sin(longitude) * radius,
      );
    }

    segments.push({ id: `lon-${longitudeDeg}`, positions: new Float32Array(positions) });
  }

  return segments;
}

function CoordinateGrid() {
  const segments = useMemo(() => buildCoordinateGrid(), []);

  return (
    <group>
      {segments.map((segment) => (
        <line key={segment.id}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" count={segment.positions.length / 3} array={segment.positions} itemSize={3} />
          </bufferGeometry>
          <lineBasicMaterial color="#6f8eb8" transparent opacity={segment.id === "lat-0" ? 0.22 : 0.12} />
        </line>
      ))}
    </group>
  );
}

function CoreGlow() {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1.35, 48, 48]} />
        <meshBasicMaterial color="#ffd39e" transparent opacity={0.9} />
      </mesh>
      <mesh scale={3.8}>
        <sphereGeometry args={[1.35, 48, 48]} />
        <meshBasicMaterial color="#ff9f5c" transparent opacity={0.08} />
      </mesh>
    </group>
  );
}

function CameraTelemetry({ controlsRef, onUpdate, modeLabel }) {
  const { camera } = useThree();
  const lastSentRef = useRef(0);

  useFrame((state) => {
    if (state.clock.elapsedTime - lastSentRef.current < 0.08) {
      return;
    }

    lastSentRef.current = state.clock.elapsedTime;
    onUpdate({
      zoom: 24 / camera.position.length(),
      yaw: Math.atan2(camera.position.x, camera.position.z),
      pitch: Math.atan2(camera.position.y, camera.position.z),
      modeLabel,
      position: camera.position.toArray(),
      target: controlsRef.current?.target?.toArray?.() ?? [0, 0, 0],
    });
  });

  return null;
}

function CameraCommandController({ command, controlsRef }) {
  const { camera } = useThree();
  const lastCommandRef = useRef(null);

  useEffect(() => {
    if (!command || command.id === lastCommandRef.current) {
      return;
    }

    lastCommandRef.current = command.id;

    if (command.type === "bookmark" && Array.isArray(command.position)) {
      camera.position.set(...command.position);
      controlsRef.current?.target?.set(...(command.target ?? [0, 0, 0]));
      controlsRef.current?.update();
      return;
    }

    if (command.type === "reset") {
      camera.position.set(0, 12, 28);
      controlsRef.current?.target?.set(0, 0, 0);
      controlsRef.current?.update();
    }
  }, [camera, command, controlsRef]);

  return null;
}

function solarScenePosition(objectId, snapshot, scaleMode) {
  if (objectId === "sun") {
    return [0, 0, 0];
  }

  const point = snapshot[objectId]?.positionAu;
  if (!point) {
    return null;
  }

  return mapOrbitPoint(
    {
      x: point.x,
      y: point.z,
      z: point.y,
    },
    scaleMode,
  );
}

function resolveObjectScenePosition(object, { catalogMarkers, cosmicScale, notableGalaxies, orbitScale, solarSnapshot }) {
  if (!object) {
    return null;
  }

  if (object.extragalactic) {
    return scenePositionFromEquatorial(object.extragalactic, cosmicScale);
  }

  if (object.scenePosition) {
    return applyMilkyWayRotation([object.scenePosition.x, object.scenePosition.y, object.scenePosition.z]);
  }

  const notableGalaxy = notableGalaxies.find((entry) => entry.id === object.id);
  if (notableGalaxy?.extragalactic) {
    return scenePositionFromEquatorial(notableGalaxy.extragalactic, cosmicScale);
  }

  const solarPosition = solarScenePosition(object.id, solarSnapshot, orbitScale);
  if (solarPosition) {
    return solarPosition;
  }

  const marker = catalogMarkers.find((entry) => entry.id === object.id);
  if (marker) {
    return applyMilkyWayRotation([
      marker.scenePosition.x * 0.12,
      marker.scenePosition.y * 0.12,
      marker.scenePosition.z * 0.12,
    ]);
  }

  return null;
}

function FlyToFocusedObject({ catalogMarkers, controlsRef, cosmicScale, focusedObject, notableGalaxies, orbitScale, solarSnapshot }) {
  const { camera } = useThree();
  const targetRef = useRef(null);

  useEffect(() => {
    const position = resolveObjectScenePosition(focusedObject, {
      catalogMarkers,
      cosmicScale,
      notableGalaxies,
      orbitScale,
      solarSnapshot,
    });

    if (!position) {
      return;
    }

    const target = new Vector3(...position);
    const currentDirection = camera.position.clone().sub(controlsRef.current?.target ?? new Vector3());
    const direction = currentDirection.length() > 0.001 ? currentDirection.normalize() : new Vector3(0.4, 0.32, 1).normalize();
    const distance = clamp(target.length() * 0.22 + 6, 9, 34);

    targetRef.current = {
      target,
      cameraPosition: target.clone().add(direction.multiplyScalar(distance)),
    };
  }, [camera, catalogMarkers, controlsRef, cosmicScale, focusedObject?.id, notableGalaxies, orbitScale]);

  useFrame(() => {
    const flight = targetRef.current;
    const controls = controlsRef.current;

    if (!flight || !controls) {
      return;
    }

    camera.position.lerp(flight.cameraPosition, 0.07);
    controls.target.lerp(flight.target, 0.08);
    controls.update();

    if (camera.position.distanceTo(flight.cameraPosition) < 0.08 && controls.target.distanceTo(flight.target) < 0.08) {
      targetRef.current = null;
    }
  });

  return null;
}

function MeasurementRuler({ catalogMarkers, cosmicScale, measurementPair, notableGalaxies, orbitScale, solarSnapshot }) {
  const line = useMemo(() => {
    if (!measurementPair?.left || !measurementPair?.right) {
      return null;
    }

    const left = resolveObjectScenePosition(measurementPair.left, {
      catalogMarkers,
      cosmicScale,
      notableGalaxies,
      orbitScale,
      solarSnapshot,
    });
    const right = resolveObjectScenePosition(measurementPair.right, {
      catalogMarkers,
      cosmicScale,
      notableGalaxies,
      orbitScale,
      solarSnapshot,
    });

    if (!left || !right) {
      return null;
    }

    const midpoint = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2, (left[2] + right[2]) / 2];
    return {
      positions: new Float32Array([...left, ...right]),
      midpoint,
    };
  }, [catalogMarkers, cosmicScale, measurementPair, notableGalaxies, orbitScale, solarSnapshot]);

  if (!line) {
    return null;
  }

  return (
    <group>
      <line>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={2} array={line.positions} itemSize={3} />
        </bufferGeometry>
          <lineBasicMaterial color="#f1d08a" transparent opacity={0.78} />
      </line>
    </group>
  );
}

export default function GalaxyScene({
  cameraCommand,
  catalogMarkers,
  density,
  depth,
  focusedObject,
  gaiaStars,
  layers,
  measurementPair,
  notableGalaxies = [],
  onCameraChange,
  onOpenCatalogGalaxy,
  onOpenGaiaStar,
  onOpenObject,
  onOpenSolarObject,
  onOpenSun,
  openNgcGalaxies = [],
  solarOrbitPaths,
  solarSnapshot,
}) {
  const safeLayers = { ...defaultLayers, ...layers };
  const quality = renderQualitySettings[safeLayers.renderQuality] ?? renderQualitySettings.balanced;
  const [hoverPreview, setHoverPreview] = useState(null);
  const controlsRef = useRef(null);
  const clearHoverPreview = () => setHoverPreview(null);
  const showCatalogData = safeLayers.sourceFilter !== "observed";
  const showVisualModels = safeLayers.sourceFilter === "all";

  return (
    <>
      <Canvas
        dpr={quality.dpr}
        gl={{ antialias: safeLayers.renderQuality !== "performance" }}
        className="galaxy-canvas"
        onCreated={({ gl }) => gl.setClearColor("#02050b", 1)}
      >
      <color attach="background" args={["#02050b"]} />
      <fog attach="fog" args={["#02050b", 26, 180]} />
      <PerspectiveCamera makeDefault position={[0, 12, 28]} fov={46} />
      <ambientLight intensity={0.3} />
      <pointLight position={[0, 0, 0]} intensity={24} color="#ffd6ae" />
      <pointLight position={[12, 8, 5]} intensity={1.8} color="#8cc8ff" />

      <group rotation={galaxyGroupRotation}>
        {safeLayers.galaxyModel && showVisualModels ? (
          <>
            <MilkyWayBackdrop density={density} depth={depth} />
            <CoreGlow />
          </>
        ) : null}
        {safeLayers.gaiaStars && showCatalogData && gaiaStars.length > 0 ? (
          <GaiaNeighborhood
            onHover={setHoverPreview}
            onHoverEnd={clearHoverPreview}
            onOpenGaiaStar={onOpenGaiaStar}
            stars={gaiaStars}
          />
        ) : null}
        {safeLayers.namedMarkers && catalogMarkers.length > 0 ? (
          <CatalogMarkerLayer
            markers={catalogMarkers}
            onHover={setHoverPreview}
            onHoverEnd={clearHoverPreview}
            onOpenObject={onOpenObject}
          />
        ) : null}
      </group>

      {safeLayers.solarOrbits ? (
        <SolarSystemOrbitLayer
          onHover={setHoverPreview}
          onHoverEnd={clearHoverPreview}
          onOpenSolarObject={onOpenSolarObject}
          paths={solarOrbitPaths}
          scaleMode={safeLayers.orbitScale}
          snapshot={solarSnapshot}
        />
      ) : null}
      {safeLayers.openNgcGalaxies ? (
        <>
          <OpenNgcGalaxyLayer
            galaxies={openNgcGalaxies}
            onHover={setHoverPreview}
            onHoverEnd={clearHoverPreview}
            onOpenCatalogGalaxy={onOpenCatalogGalaxy}
            scaleMode={safeLayers.cosmicScale}
          />
          <NotableGalaxyMarkers
            galaxies={notableGalaxies}
            onHover={setHoverPreview}
            onHoverEnd={clearHoverPreview}
            onOpenObject={onOpenObject}
            scaleMode={safeLayers.cosmicScale}
          />
        </>
      ) : null}
      <MeasurementRuler
        catalogMarkers={catalogMarkers}
        cosmicScale={safeLayers.cosmicScale}
        measurementPair={measurementPair}
        notableGalaxies={notableGalaxies}
        orbitScale={safeLayers.orbitScale}
        solarSnapshot={solarSnapshot}
      />
      {showCatalogData ? (
        <SunMarker
          dataIntegrity={safeLayers.dataIntegrity}
          onHover={setHoverPreview}
          onHoverEnd={clearHoverPreview}
          onOpenSun={onOpenSun}
        />
      ) : null}
      {safeLayers.backgroundStars ? (
        <Stars radius={190} depth={80} count={quality.backgroundStars} factor={4.5} fade={false} speed={0} />
      ) : null}
      {safeLayers.coordinateGrid ? <CoordinateGrid /> : null}
      <OrbitControls
        ref={controlsRef}
        enablePan
        maxDistance={128}
        minDistance={2.4}
        minPolarAngle={0.14}
        maxPolarAngle={Math.PI - 0.14}
      />
      <CameraCommandController command={cameraCommand} controlsRef={controlsRef} />
      <FlyToFocusedObject
        catalogMarkers={catalogMarkers}
        controlsRef={controlsRef}
        cosmicScale={safeLayers.cosmicScale}
        focusedObject={focusedObject}
        notableGalaxies={notableGalaxies}
        orbitScale={safeLayers.orbitScale}
        solarSnapshot={solarSnapshot}
      />
      <CameraTelemetry controlsRef={controlsRef} onUpdate={onCameraChange} modeLabel="Gaia DR3 + OpenNGC + Milky Way model" />
      </Canvas>
      {hoverPreview ? (
        <div className="scene-hover-pill" aria-live="polite">
          <span>{hoverPreview.badge}</span>
          <strong>{hoverPreview.title}</strong>
          <small>{hoverPreview.subtitle}</small>
        </div>
      ) : null}
    </>
  );
}
