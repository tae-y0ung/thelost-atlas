import { memo } from "react";

type Point = [number, number];

function seedRandom(key: string) {
  let bits = 2166136261;
  for (let i = 0; i < key.length; i++) bits = Math.imul(bits ^ key.charCodeAt(i), 16777619);
  bits ||= 1;
  return () => {
    bits ^= bits << 13; bits ^= bits >>> 17; bits ^= bits << 5;
    return (bits >>> 0) / 4_294_967_296;
  };
}

function outline(random: () => number, x: number, y: number, rx: number, ry: number, count: number, roughness: number) {
  const phase = random() * Math.PI * 2;
  const points = Array.from({ length: count }, (_, i): Point => {
    const angle = phase + i / count * 2 * Math.PI;
    const radius = .86 + random() * roughness;
    return [x + Math.cos(angle) * rx * radius, y + Math.sin(angle) * ry * radius];
  });
  const pair = (px: number, py: number) => `${Math.round(px)} ${Math.round(py)}`;
  const curves = points.map(([px, py], i) => {
    const [bx, by] = points[(i + 1) % count];
    const [ax, ay] = points[(i + count - 1) % count];
    const [cx, cy] = points[(i + 2) % count];
    return `C${pair(px + (bx - ax) / 6, py + (by - ay) / 6)} ${pair(bx - (cx - px) / 6, by - (cy - py) / 6)} ${pair(bx, by)}`;
  });
  return `M${pair(...points[0])}${curves.join("")}Z`;
}

const tones = ["#d3b077", "#b8b283", "#d5bd91", "#baa77c"];

export const GeneratedTerrain = memo(function GeneratedTerrain({ mapId, tree }: { mapId: string; tree: string }) {
  const random = seedRandom(mapId);
  const scheme = Math.floor(random() * tones.length);
  const center: Point = [290 + random() * 42, 151 + random() * 26];
  const land = outline(random, ...center, 133 + random() * 36, 82 + random() * 27, 26, .57);
  const islands = Array.from({ length: 1 + Math.floor(random() * 4) }, (_, i) => {
    const onLeft = i < 2;
    return outline(random, (onLeft ? 70 : 495) + random() * 32, (i % 2 === 0 ? 110 : 240) + random() * 31, 13 + random() * 36, 8 + random() * 23, 11, .44);
  });
  const lake = outline(random, center[0] + (random() * 88 - 44), center[1] + 2 + random() * 26, 13 + random() * 37, 13 + random() * 16, 10, .37);
  const treeLine = Array.from({ length: 30 }, () => [Math.round(center[0] - 98 + random() * 67), Math.round(center[1] - 52 + random() * 97)]);
  const peaks = Array.from({ length: 5 }, (_, i) => [Math.round(center[0] + i * 16 + random() * 15), Math.round(center[1] - 58 + random() * 34), Math.round(13 + random() * 10)]);
  return <g data-terrain="generated">
    <path d={land} data-shoreline="" fill={tones[scheme]} stroke="#694e35" strokeWidth="2" />
    <path d={land} fill="none" stroke="#795d41" opacity=".72" strokeWidth=".95" transform={`translate(${Math.round(-center[0] * .035)} ${Math.round(-center[1] * .06)}) scale(1.035 1.06)`} />
    <path d={land} fill="none" stroke="#9b794e" opacity=".6" strokeWidth=".9" transform={`translate(${Math.round(center[0] * .035)} ${Math.round(center[1] * .06)}) scale(.965 .94)`} />
    {islands.map((shape) => <path key={shape} d={shape} fill={tones[scheme]} stroke="#795d41" strokeWidth="1.25" />)}
    <path d={lake} fill={scheme === 1 ? "#a3a083" : "#9ea88d"} stroke="#686149" strokeWidth="1.4" />
    <path d={`M${center[0] - 65} ${center[1] + 33}q56 -55 73 -38t74 24`} fill="none" stroke="#775438" strokeDasharray="3 4" strokeWidth="1.25" />
    {treeLine.map(([x, y], i) => <use key={i} href={tree} x={x} y={y} opacity=".82" />)}
    {peaks.map(([x, y, size]) => <g key={x} transform={`translate(${x} ${y})`} stroke="#72563b" strokeWidth="1.1" strokeLinejoin="round"><path d={`M-${size} 8L0 -${size}l${size} 8 5 ${size}Z`} fill="#d8bb8c" /><path d={`M0 -${size}l-2 ${size} 5 4-2 5`} fill="none" /></g>)}
    <path d="M47 68q4-3 8 0t8 0t8 0m-11 5q4-3 8 0t8 0m349 196q4-3 8 0t8 0t8 0m40-86q4-3 8 0t8 0t8 0m-429 40q4-3 8 0t8 0t8 0" fill="none" stroke="#745438" strokeWidth=".85" opacity=".7" />
    <text x="295" y="304" textAnchor="middle" fill="#694c31" fontFamily="Georgia" fontStyle="italic" fontSize="11" letterSpacing="3">{["Insula Occulta", "Ora Viridis", "Terra Quietis", "Portus Velatus"][scheme]}</text>
  </g>;
});
