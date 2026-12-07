// Generates the line-art café racer for the home hero.
// Writes:
//   src/lib/assembly-art.ts          geometry rendered inline by src/components/assembly-hero.tsx
//   public/images/assembly/<part>.svg standalone parts (same 1200x720 canvas, swap-ready)
//   public/images/assembly/assembled.svg
// Run: node scripts/assembly-parts.mjs
//
// Shape roles: "line" = cream outline that draws itself in; "accent" = brass outline that draws in;
// "detail" = faint linework that fades in with the fill. `paint` fills the shape (or strokes it as a
// tube when `tube` is set) once the outline has drawn.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const W = 1200;
const H = 720;
const REAR = { x: 330, y: 500 };
const FRONT = { x: 905, y: 500 };
const R = 150;

const f = (n) => Math.round(n * 10) / 10;
const rad = (deg) => (deg * Math.PI) / 180;
const polar = (c, r, deg) => [f(c.x + r * Math.cos(rad(deg))), f(c.y + r * Math.sin(rad(deg)))];
const circle = (cx, cy, r) => `M${f(cx - r)} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const ellipse = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const rotatePoint = ([x, y], deg, [ox, oy]) => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [f(ox + (x - ox) * c - (y - oy) * s), f(oy + (x - ox) * s + (y - oy) * c)];
};
const poly = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
const rect = (x, y, w, h, deg = 0, origin = [x + w / 2, y + h / 2]) =>
  poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p) => rotatePoint(p, deg, origin)));
const line = (x1, y1, x2, y2) => `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
function arcBand(c, rOuter, rInner, a0, a1) {
  const [x0, y0] = polar(c, rOuter, a0);
  const [x1, y1] = polar(c, rOuter, a1);
  const [x2, y2] = polar(c, rInner, a1);
  const [x3, y3] = polar(c, rInner, a0);
  return `M${x0} ${y0}A${rOuter} ${rOuter} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${rInner} ${rInner} 0 0 0 ${x3} ${y3}Z`;
}
function arc(c, r, a0, a1) {
  const [x0, y0] = polar(c, r, a0);
  const [x1, y1] = polar(c, r, a1);
  return `M${x0} ${y0}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

function wheel(c, disc) {
  const shapes = [
    { d: `${circle(c.x, c.y, R)}${circle(c.x, c.y, R - 22)}`, role: "line", paint: "tire", evenodd: true },
    { d: `${circle(c.x, c.y, 120)}${circle(c.x, c.y, 110)}`, role: "line", paint: "steel", evenodd: true },
    { d: circle(c.x, c.y, 24), role: "line", paint: "steel" },
    { d: arc(c, R - 8, 200, 320), role: "detail" },
  ];
  // Spokes: odd spokes are hidden on small screens (data-minor) to keep mobile light.
  for (let i = 0; i < 32; i += 1) {
    const [hx, hy] = polar(c, 22, i * 11.25 + (i % 2 ? 16 : -16));
    const [rx, ry] = polar(c, 110, i * 11.25);
    shapes.push({ d: line(hx, hy, rx, ry), role: "detail", minor: i % 2 === 1 });
  }
  if (disc) {
    shapes.push({ d: `${circle(c.x, c.y, 66)}${circle(c.x, c.y, 50)}`, role: "accent", paint: "steel", evenodd: true });
    shapes.push({ d: `M${c.x - 30} ${c.y - 78}q-32 6 -50 38l20 11q15 -25 36 -30z`, role: "line", paint: "graphite" });
  } else {
    shapes.push({ d: circle(c.x, c.y, 42), role: "accent", paint: "graphite" });
  }
  return shapes;
}

const shock = (() => {
  const a = [384, 300];
  const b = [354, 456];
  const n = 9;
  const pts = [];
  for (let i = 0; i <= n * 2; i += 1) {
    const t = 0.1 + (0.8 * i) / (n * 2);
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const off = i % 2 ? 9 : -9;
    pts.push([f(x + off * 0.98), f(y + off * 0.19)]);
  }
  return `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}`;
})();

const ENGINE_PIVOT = [620, 420];
const fins = Array.from({ length: 8 }, (_, i) => {
  const y = 314 + i * 14;
  const [x1, y1] = rotatePoint([536, y], -8, ENGINE_PIVOT);
  const [x2, y2] = rotatePoint([712, y], -8, ENGINE_PIVOT);
  return { d: line(x1, y1, x2, y2), role: "detail", minor: i % 2 === 1 };
});

const PARTS = {
  frame: [
    { d: "M808 262L560 262L470 282L262 268", role: "line", paint: "tube", tube: 13 },
    { d: "M822 320L742 540L500 556L462 478", role: "line", paint: "tube", tube: 12 },
    { d: "M560 262L470 470", role: "line", paint: "tube", tube: 10 },
    { d: "M470 282L462 478", role: "line", paint: "tube", tube: 10 },
    { d: `M462 478L${REAR.x} ${REAR.y}`, role: "line", paint: "tube", tube: 16 },
    { d: poly([[813.4, 234.3], [843.4, 326.3], [820.6, 333.7], [790.6, 241.7]]), role: "line", paint: "graphite" },
    { d: line(384, 300, 354, 456), role: "line", paint: "graphite", tube: 9 },
    { d: shock, role: "accent" },
    { d: circle(462, 478, 12), role: "line", paint: "steel" },
    { d: circle(REAR.x, REAR.y, 10), role: "line", paint: "steel" },
  ],
  engine: [
    { d: rect(540, 298, 172, 132, -8, ENGINE_PIVOT), role: "line", paint: "case" },
    ...fins,
    { d: rect(556, 278, 136, 24, -8, ENGINE_PIVOT), role: "accent", paint: "steel" },
    { d: "M500 432h230q28 0 30 30l4 56q2 30 -28 30h-214q-34 0 -36 -34l-4 -50q-2 -32 18 -32z", role: "line", paint: "case" },
    { d: circle(560, 494, 34), role: "line", paint: "steel" },
    { d: circle(560, 494, 15), role: "accent" },
    { d: ellipse(690, 500, 40, 30), role: "line", paint: "steel" },
    ...Array.from({ length: 5 }, (_, i) => ({ d: line(668 + i * 11, 482, 668 + i * 11, 518), role: "detail" })),
    { d: rect(470, 380, 54, 40), role: "line", paint: "graphite" },
    { d: circle(497, 400, 11), role: "accent" },
  ],
  tank: [
    { d: "M520 268C520 214 580 176 680 176C760 176 806 210 812 248C814 262 806 272 790 274L540 282C526 282 520 278 520 268Z", role: "line", paint: "racing" },
    { d: "M540 252C556 212 616 192 690 192C746 192 786 210 798 236", role: "accent" },
    { d: "M548 262C562 226 620 206 690 206", role: "detail" },
    { d: "M600 240q40 -18 96 -4q-6 30 -48 36q-40 -2 -48 -32z", role: "detail" },
    { d: circle(742, 188, 14), role: "accent", paint: "steel" },
  ],
  seat: [
    { d: "M528 270C500 262 420 254 360 256C340 256 330 252 324 238C318 214 300 200 276 200C246 200 232 220 232 250L236 284L520 292Z", role: "line", paint: "leather" },
    { d: "M512 274C470 268 410 264 362 266", role: "accent" },
    { d: "M244 256C246 226 258 212 276 212C296 212 310 224 316 244", role: "accent" },
    { d: "M232 250L236 284L254 285L250 246Z", role: "detail", paint: "brass" },
  ],
  exhaust: [
    { d: "M704 360C752 372 770 420 764 470C758 540 730 580 620 584L410 578", role: "line", paint: "chrome", tube: 13 },
    { d: "M690 372C732 386 744 430 740 470C734 530 706 560 620 562L400 552", role: "line", paint: "chrome", tube: 11 },
    { d: "M420 560L210 520L200 566L420 594Z", role: "line", paint: "chrome" },
    { d: "M226 524L200 520L192 568L218 570Z", role: "accent", paint: "graphite" },
    { d: "M408 568L222 534", role: "detail" },
  ],
  "front-end": [
    { d: `M818 236L${FRONT.x - 6} ${FRONT.y}`, role: "line", paint: "steel", tube: 16 },
    { d: `M860 372L${FRONT.x - 3} ${FRONT.y + 4}`, role: "line", paint: "graphite", tube: 26 },
    { d: "M792 242L728 220", role: "line", paint: "graphite", tube: 12 },
    { d: rect(796, 226, 44, 18), role: "line", paint: "graphite" },
    { d: "M846 268L868 262", role: "line", paint: "graphite", tube: 8 },
    { d: circle(888, 262, 46), role: "line", paint: "graphite" },
    { d: circle(892, 262, 35), role: "accent", paint: "lens" },
    { d: circle(808, 208, 14), role: "line", paint: "graphite" },
  ],
  "rear-wheel": wheel(REAR, false),
  "front-wheel": wheel(FRONT, true),
  "tail-panel": [
    { d: "M236 284L360 290L350 330L246 318Q232 304 236 284Z", role: "line", paint: "carbon" },
    { d: "M240 300L352 306", role: "accent" },
    { d: rect(224, 292, 14, 12), role: "detail", paint: "tail-light" },
  ],
  "rear-hugger": [
    { d: arcBand(REAR, R + 20, R + 6, 236, 336), role: "line", paint: "carbon" },
    { d: arc(REAR, R + 16, 246, 326), role: "accent" },
    { d: `M${polar(REAR, R + 8, 330).join(" ")}L452 470`, role: "line", paint: "graphite", tube: 5 },
  ],
  "front-fender": [
    { d: arcBand(FRONT, R + 22, R + 8, 212, 326), role: "line", paint: "carbon" },
    { d: arc(FRONT, R + 18, 224, 314), role: "accent" },
    { d: `M${polar(FRONT, R + 10, 268).join(" ")}L${FRONT.x - 6} ${FRONT.y - 90}`, role: "line", paint: "graphite", tube: 5 },
  ],
};

// Engineering-drawing callouts: a dimension or leader line plus a label, shown as each part locks.
const DIMENSIONS = {
  frame: { path: "M262 228L262 212M262 220L808 220M808 228L808 212", text: "Cradle frame", x: 535, y: 204, anchor: "middle" },
  engine: { path: "M482 612L482 628M482 620L764 620M764 612L764 628", text: "Parallel twin", x: 623, y: 648, anchor: "middle" },
  tank: { path: "M520 150L520 134M520 142L812 142M812 150L812 134", text: "Fuel tank · hand-finished", x: 666, y: 126, anchor: "middle" },
  "rear-wheel": { path: "M180 690L180 674M180 682L480 682M480 690L480 674", text: "Wire wheel · 18 in", x: 330, y: 708, anchor: "middle" },
  "front-wheel": { path: "M755 690L755 674M755 682L1055 682M1055 690L1055 674", text: "Disc front · 18 in", x: 905, y: 708, anchor: "middle" },
  "tail-panel": { path: "M240 306L150 250L40 250", text: "Carbon tail · 2x2 twill", x: 40, y: 238, anchor: "start" },
  "rear-hugger": { path: "M458 386L500 330", text: "", x: 0, y: 0, anchor: "start" },
  "front-fender": { path: "M1000 365L1056 300L1180 300", text: "Carbon front fender · 2x2 twill", x: 1180, y: 288, anchor: "end" },
};
DIMENSIONS["rear-hugger"] = { path: "M272 340L150 180L40 180", text: "Carbon hugger · 2x2 twill", x: 40, y: 168, anchor: "start" };

const ORDER = ["rear-wheel", "front-wheel", "exhaust", "frame", "engine", "rear-hugger", "front-fender", "front-end", "tail-panel", "seat", "tank"];

// ---- TS module for the inline hero -------------------------------------------------------------
const art = ORDER.map((id) => ({ id, shapes: PARTS[id].map(({ d, role, paint, tube, evenodd, minor }) => ({ d, role, ...(paint ? { paint } : {}), ...(tube ? { tube } : {}), ...(evenodd ? { evenodd } : {}), ...(minor ? { minor } : {}) })), dimension: DIMENSIONS[id] ?? null }));
const ts = `// Generated by scripts/assembly-parts.mjs. Do not edit by hand.
export type AssemblyShapeRole = "line" | "accent" | "detail";
export type AssemblyPaint = "tire" | "steel" | "graphite" | "tube" | "case" | "racing" | "leather" | "brass" | "chrome" | "lens" | "carbon" | "tail-light";
export type AssemblyShape = { d: string; role: AssemblyShapeRole; paint?: AssemblyPaint; tube?: number; evenodd?: boolean; minor?: boolean };
export type AssemblyDimension = { path: string; text: string; x: number; y: number; anchor: "start" | "middle" | "end" };
export type AssemblyArtPart = { id: string; shapes: AssemblyShape[]; dimension: AssemblyDimension | null };

export const ASSEMBLY_VIEWBOX = { width: ${W}, height: ${H} } as const;

export const ASSEMBLY_ART: readonly AssemblyArtPart[] = ${JSON.stringify(art, null, 1)};
`;
writeFileSync(join(ROOT, "src", "lib", "assembly-art.ts"), ts);

// ---- Standalone SVG files ----------------------------------------------------------------------
const PAINT = {
  tire: "#0d0d0d", steel: "url(#steel)", graphite: "#1d2125", tube: "#202428", case: "url(#case)", racing: "url(#racing)",
  leather: "url(#leather)", brass: "#c9a24d", chrome: "url(#steel)", lens: "#e7d9b2", carbon: "url(#weave)", "tail-light": "#7a1d18",
};
const DEFS = `<defs>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ced6" stop-opacity=".55"/><stop offset=".5" stop-color="#5d636c" stop-opacity=".35"/><stop offset="1" stop-color="#c9ced6" stop-opacity=".45"/></linearGradient>
<linearGradient id="case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ced6" stop-opacity=".4"/><stop offset="1" stop-color="#3d4249" stop-opacity=".25"/></linearGradient>
<linearGradient id="racing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6a51"/><stop offset=".45" stop-color="#12372a"/><stop offset="1" stop-color="#06140e"/></linearGradient>
<linearGradient id="leather" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3424"/><stop offset="1" stop-color="#120c08"/></linearGradient>
<pattern id="weave" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="16" height="16" fill="#101010"/><rect width="8" height="4" fill="#2a2a2a"/><rect x="8" y="4" width="8" height="4" fill="#2a2a2a"/><rect y="8" width="4" height="8" fill="#1d1d1d"/><rect x="4" y="8" width="4" height="8" fill="#262626"/><rect x="8" y="12" width="8" height="4" fill="#2a2a2a"/><rect x="12" y="8" width="4" height="4" fill="#1d1d1d"/></pattern>
</defs>`;
const partMarkup = (id) => {
  const shapes = PARTS[id];
  const fills = shapes.filter((s) => s.paint).map((s) => (s.tube
    ? `<path d="${s.d}" fill="none" stroke="${PAINT[s.paint]}" stroke-width="${s.tube}" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${s.d}" fill="${PAINT[s.paint]}"${s.evenodd ? ' fill-rule="evenodd"' : ""}/>`)).join("\n");
  const lines = shapes.map((s) => `<path d="${s.d}" fill="none" stroke="${s.role === "accent" ? "#c9a24d" : "#ede4d0"}" stroke-opacity="${s.role === "detail" ? 0.35 : s.role === "accent" ? 0.9 : 0.7}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join("\n");
  return `${fills}\n${lines}`;
};
const OUT = join(ROOT, "public", "images", "assembly");
mkdirSync(OUT, { recursive: true });
for (const id of ORDER) {
  writeFileSync(join(OUT, `${id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">\n${DEFS}\n${partMarkup(id)}\n</svg>\n`);
}
writeFileSync(join(OUT, "assembled.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">\n${DEFS}\n${ORDER.map((id) => `<g id="${id}">\n${partMarkup(id)}\n</g>`).join("\n")}\n</svg>\n`);
console.log(`Wrote src/lib/assembly-art.ts and ${ORDER.length + 1} SVG files`);
