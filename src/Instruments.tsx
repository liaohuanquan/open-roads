import { useMemo } from "react";
import {
  heading,
  road,
  speedReadout,
  type Config,
  type State,
} from "./core.ts";

export function Dial({ t }: { t: State }) {
  const km = t.v * 3.6;
  const meter = "M20 112 A73 73 0 1 1 160 112";
  return (
    <div
      className="dial"
      aria-label={"驾驶仪表 " + speedReadout(t.v) + " km/h"}
      title="白点显示方向，绿色为油门，红色为制动"
    >
      <svg viewBox="0 0 180 148">
        <g fill="none" strokeWidth="6" strokeLinecap="round">
          <path d={meter} stroke="#ffffff35" />
          <path
            d={meter}
            stroke="#ffcf69"
            pathLength="200"
            strokeDasharray={km + " 201"}
            opacity={km ? 1 : 0}
          />
        </g>
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={"M90 24v" + (i % 5 ? 4 : 9)}
            transform={"rotate(" + (-106 + i * 10.6) + " 90 91)"}
            stroke="#ffffffac"
            strokeWidth={i % 5 ? 1 : 2}
          />
        ))}
        <g fill="#fff" textAnchor="middle">
          <text x="90" y="83" fontSize="45" fontWeight="600">
            {speedReadout(t.v)}
          </text>
          <text x="90" y="101" fontSize="13">
            km/h
          </text>
          <text x="24" y="130" fontSize="12">
            0
          </text>
          <text x="154" y="130" fontSize="12">
            200
          </text>
        </g>
        <path d="M55 116H125" stroke="#ffffff50" strokeWidth="3" />
        <circle
          cx={90 + Math.max(-1, Math.min(1, t.steer / 0.7)) * 35}
          cy="116"
          r="4"
          fill="#fff"
        />
        <rect x="55" y="127" width="70" height="5" rx="2" fill="#ffffff30" />
        <rect
          x="55"
          y="127"
          width={t.braking ? 70 : 70 * t.throttle}
          height="5"
          rx="2"
          fill={t.braking ? "#ff7468" : "#6ce2bf"}
        />
      </svg>
    </div>
  );
}

export function RouteMap({ t, c }: { t: State; c: Config }) {
  const r = useMemo(() => road(c.seed, c.v ?? 1), [c.seed, c.v]);
  const originX = r.x(t.s) + t.lane;
  const point = (s: number, x = r.x(s)) =>
    (85 + (x - originX) * 0.53).toFixed(2) +
    "," +
    (113 - (s - t.s) * 0.53).toFixed(2);
  const route = Array.from({ length: 76 }, (_, i) =>
    point(t.s - 76 + i * 4),
  ).join(" ");
  const trail = [...t.trail.map((p) => point(p.s, p.x)), "85,113"].join(" ");
  const end = r.station(1000);
  return (
    <svg
      className="map"
      viewBox="0 0 170 150"
      aria-label="前方道路与实际轨迹"
      role="img"
    >
      <defs>
        <pattern
          id="grid"
          width="26.5"
          height="26.5"
          patternUnits="userSpaceOnUse"
        >
          <path fill="none" d="M26.5 0H0V26.5" stroke="#ffffff28" />
        </pattern>
      </defs>
      <rect width="170" height="150" fill="url(#grid)" />
      <g fill="none" strokeLinejoin="round">
        <polyline points={route} stroke="#071724" strokeWidth="10" />
        <polyline points={route} stroke="#f9f8eb" strokeWidth="6" />
        <polyline points={trail} stroke="#42ebcc" strokeWidth="4" />
      </g>
      {!!c.mode && end - t.s < 200 && (
        <circle
          cx={85 + (r.x(end) - originX) * 0.53}
          cy={113 - (end - t.s) * 0.53}
          r="6"
          stroke="white"
          strokeWidth="2"
          fill="#df5b33"
        />
      )}
      <path
        d="M0 -12 L9 9 L0 5 L-9 9Z"
        transform={
          "translate(85 113) rotate(" + (heading(t, r) * 180) / Math.PI + ")"
        }
        fill="#ffcf69"
        stroke="#112431"
        strokeWidth="2"
      />
      <path
        d="M12 131v4h26.5v-4"
        fill="none"
        stroke="white"
        strokeWidth="1.5"
      />
      <text x="12" y="126" fill="white" fontSize="12">
        50 m
      </text>
    </svg>
  );
}
