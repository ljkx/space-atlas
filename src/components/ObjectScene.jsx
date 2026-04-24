import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Stars } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CanvasTexture,
  ClampToEdgeWrapping,
  Color,
  DoubleSide,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from "three";

const renderQualitySettings = {
  performance: {
    dpr: [1, 1],
    stars: 1200,
  },
  balanced: {
    dpr: [1, 1.5],
    stars: 2200,
  },
  high: {
    dpr: [1, 2],
    stars: 4200,
  },
};

function createCanvasTexture(width, height, painter) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  painter(context, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function pseudoNoise(x, y, seed) {
  const value = Math.sin(x * 12.9898 + y * 78.233 + seed * 45.164) * 43758.5453;
  return value - Math.floor(value);
}

function createPointSpriteTexture() {
  return createCanvasTexture(128, 128, (context, width, height) => {
    const gradient = context.createRadialGradient(width / 2, height / 2, width * 0.03, width / 2, height / 2, width / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.3, "rgba(255,255,255,0.96)");
    gradient.addColorStop(0.72, "rgba(255,255,255,0.3)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  });
}

function markMissingObservedPixels(context, width, height, baseFill) {
  const imageData = context.getImageData(0, 0, width, height);
  const { data } = imageData;
  const fallback = new Color(baseFill ?? "#6f7680");

  for (let index = 0; index < data.length; index += 4) {
    const x = (index / 4) % width;
    const y = Math.floor(index / 4 / width);
    const isNearBlack = data[index] < 12 && data[index + 1] < 12 && data[index + 2] < 12;

    if (!isNearBlack) {
      continue;
    }

    const hatch = ((x + y) % 18 < 4) || ((x - y + width) % 18 < 4);
    const brightness = hatch ? 0.92 : 0.72;

    data[index] = Math.round(fallback.r * 255 * brightness);
    data[index + 1] = Math.round(fallback.g * 255 * brightness);
    data[index + 2] = Math.round(fallback.b * 255 * brightness);
    data[index + 3] = 255;
  }

  context.putImageData(imageData, 0, 0);
}

function textureFromImage(texture, fillMissingMode, missingDataColor) {
  const image = texture.image;
  if (!image?.width || !image?.height) {
    return texture;
  }

  return createCanvasTexture(image.width, image.height, (context, width, height) => {
    context.drawImage(image, 0, 0, width, height);

    if (fillMissingMode === "unknown") {
      markMissingObservedPixels(context, width, height, missingDataColor);
    }
  });
}

function paintStar(context, width, height, baseColor, glowColor) {
  const gradient = context.createRadialGradient(width / 2, height / 2, width * 0.06, width / 2, height / 2, width / 2);
  gradient.addColorStop(0, "#fffef6");
  gradient.addColorStop(0.22, baseColor);
  gradient.addColorStop(0.72, glowColor);
  gradient.addColorStop(1, "#250d06");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < height; y += 1) {
      const alpha = pseudoNoise(x / width, y / height, 11) * 0.15;
      context.fillStyle = `rgba(255,255,255,${alpha})`;
      context.fillRect(x, y, 1, 1);
    }
  }
}

function makeRingTexture(style, color) {
  return createCanvasTexture(1024, 64, (context, width, height) => {
    context.clearRect(0, 0, width, height);

    const writeBand = (start, end, alpha) => {
      context.fillStyle = `rgba(255,255,255,${alpha})`;
      context.fillRect(width * start, 0, width * (end - start), height);
    };

    if (style === "uranus") {
      writeBand(0.1, 0.13, 0.28);
      writeBand(0.19, 0.205, 0.2);
      writeBand(0.31, 0.325, 0.22);
      writeBand(0.46, 0.49, 0.18);
      writeBand(0.72, 0.735, 0.14);
      return;
    }

    const gradient = context.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.08, "rgba(0,0,0,0.18)");
    gradient.addColorStop(0.18, color);
    gradient.addColorStop(0.28, "rgba(255,255,255,0.8)");
    gradient.addColorStop(0.42, color);
    gradient.addColorStop(0.48, "rgba(0,0,0,0.08)");
    gradient.addColorStop(0.52, "rgba(0,0,0,0.02)");
    gradient.addColorStop(0.64, color);
    gradient.addColorStop(0.78, "rgba(255,255,255,0.42)");
    gradient.addColorStop(0.9, "rgba(0,0,0,0.16)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  });
}

function makeNebulaSpriteTexture(palette) {
  return createCanvasTexture(512, 512, (context, width, height) => {
    const gradient = context.createRadialGradient(width / 2, height / 2, width * 0.08, width / 2, height / 2, width / 2);
    gradient.addColorStop(0, `${palette[0]}ee`);
    gradient.addColorStop(0.35, `${palette[1]}99`);
    gradient.addColorStop(0.75, `${palette[2]}33`);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  });
}

function buildTextureForObject(object, sourceTexture) {
  const { render } = object;

  if (render.family === "star") {
    if (render.textureUrl && sourceTexture) {
      return textureFromImage(sourceTexture, render.fillMissingMode, render.missingDataColor);
    }

    return createCanvasTexture(1024, 512, (context, width, height) => {
      paintStar(context, width, height, render.baseColor, render.glowColor);
    });
  }

  if (render.textureUrl && sourceTexture) {
    return textureFromImage(sourceTexture, render.fillMissingMode, render.missingDataColor);
  }

  return null;
}

function useSafeTexture(url) {
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    if (!url) {
      setTexture(null);
      return undefined;
    }

    let isActive = true;
    const loader = new TextureLoader();
    setTexture(null);

    const loadingTexture = loader.load(
      url,
      (loadedTexture) => {
        if (!isActive) {
          return;
        }

        loadedTexture.colorSpace = SRGBColorSpace;
        loadedTexture.wrapS = ClampToEdgeWrapping;
        loadedTexture.wrapT = ClampToEdgeWrapping;
        loadedTexture.needsUpdate = true;
        setTexture(loadedTexture);
      },
      undefined,
      () => {
        if (isActive) {
          setTexture(null);
        }
      },
    );

    return () => {
      isActive = false;
      loadingTexture.dispose?.();
    };
  }, [url]);

  return texture;
}

function toSceneVector(vector, distance) {
  return [vector.x * distance, vector.z * distance, vector.y * distance];
}

function getReadableSceneRadius(object) {
  if (object.render.family === "nebula") {
    return 3.8;
  }

  if (object.render.family === "cluster") {
    return 3.1;
  }

  if (object.render.family === "black-hole") {
    return 2.2;
  }

  if (object.render.family === "galaxy") {
    return 3.35;
  }

  if (object.render.family === "unresolved-body") {
    return 1.02;
  }

  return object.kind === "star"
    ? object.id === "betelgeuse"
      ? 2.15
      : 1.45
    : object.kind === "moon"
      ? 0.96
      : object.id === "jupiter" || object.id === "saturn"
        ? 1.32
        : 1.1;
}

function getSceneRadius(object, scaleMode = "readable") {
  const readableRadius = getReadableSceneRadius(object);

  if (scaleMode !== "relative-radius") {
    return readableRadius;
  }

  if (Number.isFinite(object.stats?.diameterKm)) {
    const earthDiameterKm = 12756;
    const relative = object.stats.diameterKm / earthDiameterKm;
    return Math.max(0.42, Math.min(6.2, 1.05 * Math.pow(relative, 0.28)));
  }

  if (Number.isFinite(object.stats?.diameterLightYears)) {
    return Math.max(1.4, Math.min(6.4, 1.15 + Math.log10(object.stats.diameterLightYears + 1) * 1.25));
  }

  return readableRadius;
}

function getSurfaceMaterialProps(object) {
  if (object.kind === "star") {
    return {
      roughness: 0.72,
      metalness: 0,
      emissive: object.render.glowColor,
      emissiveIntensity: 1.35,
    };
  }

  if (object.render.family === "textured-planet" || object.render.family === "rocky" || object.render.family === "earth") {
    return {
      roughness: object.kind === "moon" ? 0.96 : 0.92,
      metalness: 0.02,
    };
  }

  return {
    roughness: 0.95,
    metalness: 0,
  };
}

function NebulaObject({ object, sceneRadius }) {
  const texture = useMemo(
    () => makeNebulaSpriteTexture(object.render.palette ?? ["#74b3ff", "#88c2ff", "#f2caad"]),
    [object.render.palette],
  );
  const sprites = useMemo(
    () => [
      { position: [0, 0, 0], scale: [sceneRadius * 2.8, sceneRadius * 2.2, 1] },
      { position: [-sceneRadius * 0.7, sceneRadius * 0.3, -sceneRadius * 0.35], scale: [sceneRadius * 2.2, sceneRadius * 1.7, 1] },
      { position: [sceneRadius * 0.65, -sceneRadius * 0.25, sceneRadius * 0.4], scale: [sceneRadius * 1.8, sceneRadius * 1.4, 1] },
    ],
    [sceneRadius],
  );

  return (
    <group>
      {sprites.map((sprite, index) => (
        <sprite key={`${object.id}-sprite-${index}`} position={sprite.position} scale={sprite.scale}>
          <spriteMaterial map={texture} transparent opacity={0.88 - index * 0.12} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

function ClusterObject({ object, sceneRadius }) {
  const spriteTexture = useMemo(() => createPointSpriteTexture(), []);
  const points = useMemo(() => {
    const count = 1800;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const baseColor = new Color(object.render.baseColor ?? "#d8e7ff");

    for (let index = 0; index < count; index += 1) {
      const stride = index * 3;
      const radius = Math.pow(pseudoNoise(index, 0.11, 3), 0.65) * sceneRadius * 1.45;
      const theta = pseudoNoise(index, 0.23, 5) * Math.PI * 2;
      const phi = Math.acos(2 * pseudoNoise(index, 0.37, 7) - 1);
      const jitter = 0.85 + pseudoNoise(index, 0.51, 11) * 0.3;

      positions[stride] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[stride + 1] = Math.cos(phi) * radius;
      positions[stride + 2] = Math.sin(phi) * Math.sin(theta) * radius;

      colors[stride] = baseColor.r * jitter;
      colors[stride + 1] = baseColor.g * jitter;
      colors[stride + 2] = baseColor.b * jitter;
    }

    return { positions, colors };
  }, [object.render.baseColor, sceneRadius]);

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={points.positions.length / 3} array={points.positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={points.colors.length / 3} array={points.colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        map={spriteTexture}
        alphaMap={spriteTexture}
        alphaTest={0.2}
        size={0.09}
        sizeAttenuation
        transparent
        opacity={0.96}
        vertexColors
        depthWrite={false}
      />
    </points>
  );
}

function BlackHoleObject({ object, sceneRadius }) {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[sceneRadius * 0.52, 64, 64]} />
        <meshStandardMaterial color="#06070a" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0.2, 0]}>
        <torusGeometry args={[sceneRadius * 1.02, sceneRadius * 0.24, 28, 100]} />
        <meshBasicMaterial color={object.render.baseColor ?? "#f2bf76"} transparent opacity={0.92} />
      </mesh>
      <mesh scale={1.85}>
        <sphereGeometry args={[sceneRadius * 0.52, 48, 48]} />
        <meshBasicMaterial color={object.render.baseColor ?? "#f2bf76"} transparent opacity={0.08} />
      </mesh>
    </group>
  );
}

function GalaxyObject({ object, sceneRadius }) {
  const spriteTexture = useMemo(() => createPointSpriteTexture(), []);
  const points = useMemo(() => {
    const count = object.render.styleKey === "irregular" ? 2600 : 3600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const baseColor = new Color(object.render.baseColor ?? "#dce6ff");
    const warmCore = new Color("#f2d4a6");
    const isIrregular = object.render.styleKey === "irregular";

    for (let index = 0; index < count; index += 1) {
      const stride = index * 3;
      const a = pseudoNoise(index, 0.13, 19);
      const b = pseudoNoise(index, 0.31, 23);
      const c = pseudoNoise(index, 0.47, 29);
      const radius = isIrregular
        ? Math.pow(a, 0.55) * sceneRadius * 1.15
        : Math.pow(a, 0.68) * sceneRadius * 1.42;
      const arm = isIrregular ? b * Math.PI * 2 : b > 0.5 ? 0 : Math.PI;
      const theta = isIrregular
        ? b * Math.PI * 2
        : arm + radius * 1.35 + (c - 0.5) * 0.62;
      const diskJitter = isIrregular ? 0.72 : 0.22;

      positions[stride] = Math.cos(theta) * radius + (pseudoNoise(index, 0.73, 31) - 0.5) * sceneRadius * diskJitter;
      positions[stride + 1] = (pseudoNoise(index, 0.89, 37) - 0.5) * sceneRadius * (isIrregular ? 0.34 : 0.12);
      positions[stride + 2] = Math.sin(theta) * radius + (pseudoNoise(index, 0.97, 41) - 0.5) * sceneRadius * diskJitter;

      const coreBlend = Math.max(0, 1 - radius / (sceneRadius * 0.8));
      const color = baseColor.clone().lerp(warmCore, coreBlend * 0.75);
      const brightness = 0.72 + pseudoNoise(index, 0.53, 43) * 0.45;
      colors[stride] = color.r * brightness;
      colors[stride + 1] = color.g * brightness;
      colors[stride + 2] = color.b * brightness;
    }

    return { colors, positions };
  }, [object.render.baseColor, object.render.styleKey, sceneRadius]);

  return (
    <group rotation={[0.42, 0.18, -0.28]}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={points.positions.length / 3} array={points.positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={points.colors.length / 3} array={points.colors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          map={spriteTexture}
          alphaMap={spriteTexture}
          alphaTest={0.18}
          size={0.075}
          sizeAttenuation
          transparent
          opacity={0.96}
          vertexColors
          depthWrite={false}
        />
      </points>
      <mesh>
        <sphereGeometry args={[sceneRadius * 0.18, 32, 32]} />
        <meshBasicMaterial color="#f2d4a6" transparent opacity={0.72} />
      </mesh>
    </group>
  );
}

function WorldAtmosphere({ color, opacity = 0.12, scale = 1.06 }) {
  if (!color) {
    return null;
  }

  return (
    <>
      <mesh scale={scale}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} />
      </mesh>
      <mesh scale={scale * 1.04}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * 0.42} />
      </mesh>
    </>
  );
}

function ObjectBody({ object, texture, sceneRadius }) {
  const surfaceProps = getSurfaceMaterialProps(object);
  const ringTexture = useMemo(
    () => (object.render.rings ? makeRingTexture(object.render.rings.style, object.render.rings.color) : null),
    [object.render.rings],
  );

  if (object.render.family === "nebula") {
    return <NebulaObject object={object} sceneRadius={sceneRadius} />;
  }

  if (object.render.family === "cluster") {
    return <ClusterObject object={object} sceneRadius={sceneRadius} />;
  }

  if (object.render.family === "black-hole") {
    return <BlackHoleObject object={object} sceneRadius={sceneRadius} />;
  }

  if (object.render.family === "galaxy") {
    return <GalaxyObject object={object} sceneRadius={sceneRadius} />;
  }

  if (object.render.family === "unresolved-body") {
    return (
      <group>
        <mesh>
          <sphereGeometry args={[sceneRadius, 80, 80]} />
          <meshStandardMaterial color={object.render.baseColor ?? "#808891"} roughness={0.98} metalness={0} />
        </mesh>
      </group>
    );
  }

  if (object.render.family === "venus-clouds" || object.render.family === "titan-haze" || object.render.family === "ice-giant-observed") {
    return (
      <group>
        <mesh>
          <sphereGeometry args={[sceneRadius, 96, 96]} />
          <meshStandardMaterial color={object.render.baseColor ?? "#c8cdd4"} roughness={1} metalness={0} />
        </mesh>
        <group scale={sceneRadius}>
          <WorldAtmosphere
            color={object.render.atmosphereColor}
            opacity={object.render.family === "titan-haze" ? 0.24 : 0.14}
            scale={1.06}
          />
        </group>
        {object.render.rings ? (
          <mesh rotation={[Math.PI / 2.6, 0, 0]}>
            <ringGeometry
              args={[sceneRadius * object.render.rings.innerScale, sceneRadius * object.render.rings.outerScale, 160]}
            />
            <meshBasicMaterial map={ringTexture} side={DoubleSide} transparent opacity={0.88} />
          </mesh>
        ) : null}
      </group>
    );
  }

  return (
    <group>
      {object.kind === "star" ? (
        <>
          <mesh>
            <sphereGeometry args={[sceneRadius, 88, 88]} />
            <meshStandardMaterial map={texture ?? undefined} {...surfaceProps} />
          </mesh>
          <mesh scale={2.35}>
            <sphereGeometry args={[sceneRadius, 56, 56]} />
            <meshBasicMaterial color={object.render.glowColor} transparent opacity={0.12} />
          </mesh>
        </>
      ) : (
        <>
          <mesh>
            <sphereGeometry args={[sceneRadius, 96, 96]} />
            <meshStandardMaterial map={texture ?? undefined} {...surfaceProps} />
          </mesh>
          {object.render.family === "earth" ? (
            <group scale={sceneRadius}>
              <WorldAtmosphere color={object.render.atmosphereColor} opacity={0.12} scale={1.08} />
            </group>
          ) : null}
          {object.render.rings ? (
            <mesh rotation={[Math.PI / 2.6, 0, 0]}>
              <ringGeometry
                args={[sceneRadius * object.render.rings.innerScale, sceneRadius * object.render.rings.outerScale, 160]}
              />
              <meshBasicMaterial map={ringTexture} side={DoubleSide} transparent opacity={0.88} />
            </mesh>
          ) : null}
        </>
      )}
    </group>
  );
}

function ObjectBodyLoader({ object, sceneRadius }) {
  const sourceTexture = useSafeTexture(object.render.textureUrl);
  const texture = useMemo(() => buildTextureForObject(object, sourceTexture), [object, sourceTexture]);

  return <ObjectBody object={object} texture={texture} sceneRadius={sceneRadius} />;
}

function ObjectSceneTelemetry({ controlsRef, onUpdate, label }) {
  const { camera } = useThree();
  const lastSentRef = useRef(0);

  useFrame((state) => {
    if (state.clock.elapsedTime - lastSentRef.current < 0.08) {
      return;
    }

    lastSentRef.current = state.clock.elapsedTime;
    onUpdate({
      zoom: 8 / camera.position.length(),
      yaw: Math.atan2(camera.position.x, camera.position.z),
      pitch: Math.atan2(camera.position.y, camera.position.z),
      modeLabel: label,
      position: camera.position.toArray(),
      target: controlsRef.current?.target?.toArray?.() ?? [0, 0, 0],
    });
  });

  return null;
}

function ObjectCameraCommandController({ command, controlsRef, initialPosition }) {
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
      camera.position.set(...initialPosition);
      controlsRef.current?.target?.set(0, 0, 0);
      controlsRef.current?.update();
    }
  }, [camera, command, controlsRef, initialPosition]);

  return null;
}

export default function ObjectScene({ cameraCommand, layers, object, liveMetrics, onCameraChange }) {
  const sceneRadius = useMemo(() => getSceneRadius(object, layers?.objectScale), [layers?.objectScale, object]);
  const quality = renderQualitySettings[layers?.renderQuality] ?? renderQualitySettings.balanced;
  const controlsRef = useRef(null);

  const sunDirection = liveMetrics?.sunDirection ?? { x: 0.9, y: 0.2, z: 0.5 };
  const observerDirection = liveMetrics?.observerDirection ?? { x: 0.8, y: 0.15, z: 0.55 };
  const cameraDistance =
    object.render.family === "nebula"
      ? sceneRadius * 2.4
      : object.render.family === "cluster"
        ? sceneRadius * 2.6
        : object.kind === "star"
          ? sceneRadius * 5.4
          : sceneRadius * 5.8;
  const cameraPosition = toSceneVector(observerDirection, cameraDistance);
  const sunLightPosition = toSceneVector(sunDirection, Math.max(sceneRadius * 6, 8));
  const minDistance = Math.max(sceneRadius * 1.4, 2.1);
  const maxDistance = Math.max(sceneRadius * 240, 320);
  const cameraFar = Math.max(maxDistance * 3, 1200);
  const fogNear = Math.max(sceneRadius * 20, 54);
  const fogFar = maxDistance * 1.7;
  const starRadius = Math.max(maxDistance * 1.35, 460);

  return (
    <Canvas
      dpr={quality.dpr}
      gl={{ antialias: layers?.renderQuality !== "performance" }}
      className="galaxy-canvas"
      onCreated={({ gl }) => gl.setClearColor("#03050a", 1)}
    >
      <color attach="background" args={["#03050a"]} />
      <fog attach="fog" args={["#03050a", fogNear, fogFar]} />
      <PerspectiveCamera makeDefault position={cameraPosition} fov={34} near={0.1} far={cameraFar} />
      <ambientLight intensity={object.kind === "star" ? 0.2 : 0.38} />
      <directionalLight position={sunLightPosition} intensity={object.kind === "star" ? 1.2 : 3.1} color="#fff4d9" />
      <pointLight position={[-6, 2, -4]} intensity={object.kind === "star" ? 0.7 : 0.65} color="#8ebeff" />

      <ObjectBodyLoader object={object} sceneRadius={sceneRadius} />
      {(layers?.backgroundStars ?? true) ? (
        <Stars radius={starRadius} depth={starRadius * 0.35} count={quality.stars} factor={3.2} fade={false} speed={0} />
      ) : null}
      <OrbitControls ref={controlsRef} enablePan={false} minDistance={minDistance} maxDistance={maxDistance} zoomSpeed={1.35} />
      <ObjectCameraCommandController command={cameraCommand} controlsRef={controlsRef} initialPosition={cameraPosition} />
      <ObjectSceneTelemetry controlsRef={controlsRef} onUpdate={onCameraChange} label={`Object view: ${object.name}`} />
    </Canvas>
  );
}
