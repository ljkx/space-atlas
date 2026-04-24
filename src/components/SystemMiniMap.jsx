function projectPoint(longitudeDeg, radius, size) {
  const radians = (longitudeDeg * Math.PI) / 180;
  const scaledRadius = 18 + Math.log1p(radius) * 40;
  const center = size / 2;
  return {
    x: center + Math.cos(radians) * scaledRadius,
    y: center + Math.sin(radians) * scaledRadius,
  };
}

export default function SystemMiniMap({ entries, snapshot, selectedObject }) {
  const solarBodies = entries.filter(
    (entry) =>
      entry.category === "solar-system" &&
      entry.astronomyBody &&
      entry.kind !== "moon" &&
      entry.id !== "sun",
  );
  const size = 220;
  const center = size / 2;

  return (
    <svg className="system-map" viewBox={`0 0 ${size} ${size}`} aria-label="Current solar system map">
      {[0.39, 0.72, 1, 1.52, 5.2, 9.54, 19.19, 30.07, 39.48].map((orbitRadius) => (
        <circle
          key={orbitRadius}
          cx={center}
          cy={center}
          r={18 + Math.log1p(orbitRadius) * 40}
          className="system-map-orbit"
        />
      ))}

      <circle cx={center} cy={center} r="5.5" className="system-map-sun" />

      {solarBodies.map((entry) => {
        const body = snapshot[entry.id];
        if (!body) {
          return null;
        }

        const point = projectPoint(body.eclipticLongitudeDeg, body.heliocentricDistanceAu, size);
        const isSelected =
          selectedObject.id === entry.id ||
          (selectedObject.id === "moon" && entry.id === "earth");

        return (
          <g key={entry.id}>
            <circle
              cx={point.x}
              cy={point.y}
              r={isSelected ? 5.6 : 3.6}
              className={isSelected ? "system-map-body is-selected" : "system-map-body"}
            />
            {isSelected ? (
              <text x={point.x + 8} y={point.y - 8} className="system-map-label">
                {entry.name}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
