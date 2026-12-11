import { useId } from "react";
import { GeneratedTerrain } from "./GeneratedTerrain";

const coast = "M112 90c35-20 50 9 83-10s53-43 94-29c33 11 33 30 63 35s43-19 77-8c31 10 46 2 58 22 11 18-20 28-9 51 13 28 56 25 55 50-1 21-36 32-60 25-21-6-38-10-56 6-28 25-29 41-62 45-30 4-50-18-83-11-26 6-43 31-77 24-30-6-22-32-48-41-24-8-52 14-70-4-18-19 8-37 1-60-6-22-52-21-49-46 3-22 45-21 51-37 2-7 14-11 32-12Z";
const treeGroves = [[127,153,21],[179,103,16],[319,89,12],[403,109,17],[430,185,22],[236,223,24],[333,240,15],[152,215,13]];
const hills = [[218,116,14],[239,103,20],[261,114,16],[282,93,23],[308,121,22],[338,128,14],[364,146,18],[384,154,12],[350,165,12],[199,186,17],[221,182,19],[250,175,13],[270,186,18]];
const ripples = [[56,69],[85,55],[142,49],[380,51],[456,47],[512,69],[549,104],[62,109],[70,255],[45,231],[102,286],[135,294],[472,266],[512,284],[550,246],[562,181],[507,138],[68,178],[378,302],[271,313]];
const forestGroves = [[80,143,23],[130,174,29],[82,211,24],[155,232,29],[211,204,23],[235,271,25],[124,279,27],[215,152,16],[292,87,20],[355,67,17],[417,99,26],[493,124,22],[539,162,20],[500,270,25],[430,289,17]];
const valleyRiver = "M336 14c-8 31 5 44-13 67-16 19-45 34-42 59 3 19 31 18 44 34s-3 23-17 31c-17 10-25 29-13 46 12 18 19 35 7 69";
const forestLake = "M361 178c17-12 45-12 58 0 14 11 34 10 47 25 10 12 1 24-17 25-12 1-18-4-27 2-14 11-12 26-27 28-16 2-23-13-36-15-10-1-18 5-25-3-7-9 8-16 12-25 7-13 3-28 15-37Z";

function ForestTerrain({ tree, wash }: { tree: string; wash: string }) {
  return <g data-terrain="forest">
    <path d="M19 108c67-43 145-45 217 8 34 25 24 54 2 94-18 34 42 74 27 104H19Zm562-8c-63-19-138-68-191-48-27 10-23 46 6 66 23 15 58 9 84 42 24 31 16 62 22 89 6 26 33 44 79 46Z" fill={wash} opacity=".34"/>
    <g fill="none" stroke="#87724a" strokeWidth=".9" opacity=".7">
      <path d="M18 91c45-11 79-37 110-41 37-5 82 8 113 44s30 57 13 87m-236-106C57 71 91 43 128 38s88 7 120 50c21 28 27 45 22 66M41 246c26-8 29-23 55-30 31-8 71 5 96 31 18 20 26 50 46 68m-182-55c21-15 33-22 46-24 34-6 67 13 82 32 12 15 22 37 33 47"/>
      <path d="M374 44c23-20 63-13 97 3m-88 7c21-13 49-9 76 1m13 235c27-30 61-37 107-23m-95 30c26-22 64-27 95-18m-83 27c34-17 63-13 83-8"/>
    </g>
    <g fill="#c2aa78" stroke="#665038" strokeWidth="1.25" strokeLinejoin="round">
      <path d="m42 112 32-36 12 11 37-52 30 41 20-25 29 38 17-9 29 35-32-5-25 6-24-8-31 10-30-6-28 10Z"/>
      <path d="m74 76 1 18 7 5-4 9m45-73 1 33 8 8-5 15 9 16m37-56 1 24 10 12-3 14m38-21 2 19 7 6" fill="none"/>
      <path d="m123 36 1 31 8 9-5 15 9 16 18-6-18-37Zm50 17 1 22 10 12-3 14 13-12Z" fill="#846849" stroke="none" opacity=".45"/>
      <path d="m75 86-17 23m56-55-12 26m13-10-13 24m9-6-4 13m59-35-12 24m65 1-13 15" fill="none" strokeWidth=".8"/>
    </g>
    <path d={valleyRiver} fill="none" stroke="#665b43" strokeWidth="7" opacity=".82"/>
    <path d={valleyRiver} fill="none" stroke="#9d9c7c" strokeWidth="4.5"/>
    <path d="M319 190c18-4 25-8 40-10" fill="none" stroke="#736b51" strokeWidth="3.2"/>
    <path d={forestLake} fill="#aaa986" stroke="#625c43" strokeWidth="1.8"/>
    <path d={forestLake} transform="translate(-27 -15) scale(1.07)" fill="none" stroke="#71674d" strokeWidth=".75" opacity=".75"/>
    <path d="M370 203q4-2 9 0t9 0m-10 6q4-2 9 0t9 0m24 2q4-2 9 0t9 0m-62 25q4-2 9 0t9 0" fill="none" stroke="#615c44" strokeWidth=".8"/>
    {forestGroves.flatMap(([x,y,n], j) => Array.from({ length: n }, (_, i) => <use key={`${j}-${i}`} href={tree} x={x + ((i * 23 + j * 13) % 71) - 35} y={y + ((i * 17 + j * 5) % 43) - 21} opacity={.50 + i % 5 / 10}/>))}
    <path d="M75 254c68-1 48-49 111-56 56-6 55-60 103-65 46-5 59 16 100 12s79-31 111-11m-111 11c1 13-10 19-15 27" fill="none" stroke="#83532e" strokeWidth="1.4" strokeDasharray="3 4"/>
    <g fill="#9b744c" stroke="#59432d" strokeWidth="1.1"><path d="m377 140 7-8 7 8h-2v9h-10v-9Zm13 0 7-7 7 7h-2v8h-10v-8Z"/><path d="m72 258 10-8 11 6m-19 3 10-8 10 6" fill="none" strokeWidth="2"/></g>
    <path d="m276 128 12 12m-15-9 12 12m-10-12 9 8" fill="none" stroke="#654328" strokeWidth="1.2"/>
  </g>;
}

export function Atlas({ variant = "first" }: { variant?: string }) {
  const id = useId();
  const forest = variant === "forest";
  const url = (name: string) => `url(#${id}-${name})`;
  const ref = (name: string) => `#${id}-${name}`;
  return <svg viewBox="0 0 600 334" preserveAspectRatio="none" className="atlas-art" aria-hidden="true">
    <defs>
      <radialGradient id={`${id}-paper`}><stop stopColor="#e5cb93"/><stop offset=".70" stopColor="#d7b678"/><stop offset="1" stopColor="#a77743"/></radialGradient>
      <linearGradient id={`${id}-land`} x2="1" y2="1"><stop stopColor="#c4ab71"/><stop offset=".57" stopColor="#e3ca90"/><stop offset="1" stopColor="#b69157"/></linearGradient>
      <radialGradient id={`${id}-forest`}><stop stopColor="#918757"/><stop offset="1" stopColor="#6d6e45" stopOpacity="0"/></radialGradient>
      <pattern id={`${id}-grid`} width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0v34" fill="none" stroke="#77573a" strokeOpacity=".20" strokeWidth=".65"/></pattern>
      <filter id={`${id}-noise`}><feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".32"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter>
      <g id={`${id}-tree`} fill="none" stroke="#594c29" strokeWidth=".9" strokeLinejoin="round"><path d="m0-8-3 5h1l-3 5H5L2-3h1L0-8Zm0 10v3"/><path d="M0-6v7" opacity=".6"/></g>
      <g id={`${id}-wave`} fill="none" stroke="#78563d" strokeWidth=".8"><path d="M-10 0q3-2 6 0t6 0t6 0m-12 4q3-2 6 0t6 0"/></g>
    </defs>
    <rect width="600" height="334" fill={url("paper")} filter={url("noise")}/>
    <rect x="9" y="9" width="582" height="316" fill={url("grid")} stroke="#775336" strokeWidth="1"/>
    <rect x="14" y="14" width="572" height="306" fill="none" stroke="#775336" strokeWidth=".6" opacity=".7"/>
    {forest ? <ForestTerrain tree={ref("tree")} wash={url("forest")} /> : variant !== "first" ? <GeneratedTerrain mapId={variant} tree={ref("tree")} /> : <g data-terrain="island">
      <path d={coast} transform="translate(-13 -12) scale(1.045 1.075)" fill="none" stroke="#7c5b38" strokeWidth=".8" opacity=".52"/>
      <path d={coast} transform="translate(-7 -6) scale(1.023 1.037)" fill="none" stroke="#7c5b38" strokeWidth="1" opacity=".64"/>
      <path d={coast} fill={url("land")} stroke="#684a2c" strokeWidth="2.15" strokeLinejoin="round"/>
      <path d={coast} transform="translate(7 6) scale(.976 .96)" fill="none" stroke="#98764b" strokeWidth=".9" opacity=".8"/>
      <path d="M298 127c-5 33 13 29-11 48-14 11-8 32-36 44-17 7-16 21-14 51m52-97c24 1 35 3 46 18s37 27 76 39" fill="none" stroke="#776448" strokeWidth="2" opacity=".75"/>
      <path d="M298 127c-5 33 13 29-11 48-14 11-8 32-36 44-17 7-16 21-14 51m52-97c24 1 35 3 46 18s37 27 76 39" fill="none" stroke="#c0a77b" strokeWidth=".7"/>
      <path d="M137 213c90-36 89-73 106-72s64 62 100 52 32-50 70-49m-70 49c18 29 9 39-13 58" stroke="#805437" strokeWidth="1.25" strokeDasharray="3 4" fill="none"/>
      {treeGroves.flatMap(([x,y,n], j) => Array.from({ length: n }, (_, i) => <use key={`${j}-${i}`} href={ref("tree")} x={x + ((i * 31 + j * 7) % 61) - 30} y={y + ((i * 19 + j * 5) % 31) - 15} opacity={.57 + i % 4 / 10}/>))}
      <g stroke="#6e5033" strokeWidth="1" strokeLinejoin="round">{hills.map(([x,y,s]) => <g key={x + "-" + y} transform={`translate(${x} ${y}) scale(${s / 18})`}><path d="m-13 7 8-12 2 2 5-10 7 10 6 10" fill="#d9b77d"/><path d="m2-13 1 12 3 1-1 3 4 4m-12-9-4 7m11-4 4 4m-8-4-2 5" fill="none"/></g>)}</g>
      <g fill="#ccb17a" stroke="#684a2c" strokeWidth="1.15"><path d="M89 271c11-10 15 5 26 3 10-1 14 4 8 9-9 7-40 1-34-12Zm416-33c2-8 11-2 15-7s15 1 12 6c-4 8-29 11-27 1Zm-77 46c16-6 22-1 17 5s-28 2-17-5Z"/></g>
      <g fill="#8a633b" stroke="#533a24" strokeWidth=".85"><path d="m320 190 8-8 7 8h-2v8h-11v-8Zm12-3 8-7 7 7h-2v8h-10v-8Zm-176 13 7-7 8 7h-2v7h-11v-7Zm258-67v-10h3v3h3v-3h3v11h4v-7h3v3h3v-3h3v14h-24v-8Z"/></g>
      {ripples.map(([x,y]) => <use key={`${x}-${y}`} href={ref("wave")} x={x} y={y} opacity=".61"/>)}
    </g>}
    <g transform="translate(530 63)" fill="none" stroke="#654329" strokeWidth=".9"><circle r="25"/><circle r="20" opacity=".7"/><path d="M0-32 5-6 25 0 5 5 0 30-5 5-25 0-5-6Z" fill="#dda866"/><path d="M0-32V30M-25 0h50m-40-15 30 30m0-30-30 30M0-32 5-6 0 0-5-6Z" fill="#7e5033"/><circle r="3" fill="#dfbd83"/><text x="0" y="-37" fill="#624027" stroke="none" textAnchor="middle" fontSize="11" fontFamily="Georgia">N</text></g>
    <g transform="translate(47 276)" fill="none" stroke="#68472b" strokeWidth="1"><path d="M0 10h48m-48-3v7m12-7v7m12-7v7m24-7v7M0 10h12m12 0h12"/><path d="M0 11h12m12 0h12" strokeWidth="3"/><text y="25" fill="#67472d" stroke="none" fontSize="7" fontFamily="Georgia">Scala itineris</text></g>
    {(forest || variant === "first") && <text x={forest ? 332 : 275} y={forest ? 310 : 303} fill="#694c31" fillOpacity=".85" fontFamily="Georgia" fontStyle="italic" fontSize="11" letterSpacing="3">{forest ? "Silva Temporum" : "Mare Memoriae"}</text>}
  </svg>;
}
