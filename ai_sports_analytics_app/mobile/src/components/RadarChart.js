import React from "react";
import Svg, { Circle, Line, Polygon, Text as SvgText } from "react-native-svg";

function toPoint(cx, cy, radius, angleDeg) {
  const angle = (Math.PI / 180) * angleDeg;
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

function pointsToString(points) {
  return points.map((p) => `${p[0]},${p[1]}`).join(" ");
}

export default function RadarChart({ values, labels, size = 280, color = "#00C2FF" }) {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.35;
  const n = values.length;
  const axes = Array.from({ length: n }, (_, i) => -90 + (360 / n) * i);

  const levels = [0.25, 0.5, 0.75, 1];
  const gridPolygons = levels.map((lvl) =>
    pointsToString(axes.map((a) => toPoint(cx, cy, maxR * lvl, a)))
  );

  const dataPoints = axes.map((a, i) => toPoint(cx, cy, maxR * values[i], a));

  return (
    <Svg width={size} height={size}>
      {gridPolygons.map((poly, idx) => (
        <Polygon key={`g-${idx}`} points={poly} fill="none" stroke="#526D82" strokeWidth="1" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = toPoint(cx, cy, maxR, a);
        const [tx, ty] = toPoint(cx, cy, maxR + 16, a);
        return (
          <React.Fragment key={`axis-${i}`}>
            <Line x1={cx} y1={cy} x2={x} y2={y} stroke="#526D82" strokeWidth="1" />
            <SvgText x={tx} y={ty} fill="#ffffff" fontSize="10" textAnchor="middle">
              {labels[i]}
            </SvgText>
          </React.Fragment>
        );
      })}
      <Polygon points={pointsToString(dataPoints)} fill={color} fillOpacity="0.35" stroke={color} strokeWidth="2" />
      {dataPoints.map((p, idx) => (
        <Circle key={`c-${idx}`} cx={p[0]} cy={p[1]} r="3" fill={color} />
      ))}
    </Svg>
  );
}
