import type { AssemblyPaint } from "@/lib/assembly-art";

/** Paint for each fill role: quiet gradients so the cream line-art stays the hero. */
export const PAINT: Record<AssemblyPaint, string> = {
  tire: "url(#am-tire)",
  steel: "url(#am-steel)",
  graphite: "rgb(29 33 37 / .85)",
  tube: "rgb(36 40 45 / .9)",
  case: "url(#am-case)",
  racing: "url(#am-racing)",
  leather: "url(#am-leather)",
  brass: "rgb(201 162 77 / .8)",
  chrome: "url(#am-steel)",
  lens: "url(#am-lens)",
  carbon: "url(#am-weave)",
  "tail-light": "rgb(122 29 24 / .9)",
};

export function AssemblyBikeDefs({ mask }: { mask: React.ReactNode }) {
  return (
    <defs>
      <linearGradient id="am-steel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c9ced6" stopOpacity=".5" />
        <stop offset=".5" stopColor="#5d636c" stopOpacity=".28" />
        <stop offset="1" stopColor="#c9ced6" stopOpacity=".4" />
      </linearGradient>
      <linearGradient id="am-case" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c9ced6" stopOpacity=".34" />
        <stop offset="1" stopColor="#3d4249" stopOpacity=".18" />
      </linearGradient>
      <radialGradient id="am-tire" cx=".5" cy=".5" r=".5">
        <stop offset=".8" stopColor="#0b0b0b" />
        <stop offset="1" stopColor="#1c1c1c" />
      </radialGradient>
      <linearGradient id="am-racing" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a6a51" />
        <stop offset=".45" stopColor="#12372a" />
        <stop offset="1" stopColor="#06140e" />
      </linearGradient>
      <linearGradient id="am-leather" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a3424" />
        <stop offset="1" stopColor="#120c08" />
      </linearGradient>
      <radialGradient id="am-lens" cx=".4" cy=".4" r=".7">
        <stop offset="0" stopColor="#fffbe9" stopOpacity=".9" />
        <stop offset="1" stopColor="#5d5540" stopOpacity=".6" />
      </radialGradient>
      <pattern id="am-weave" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <rect width="14" height="14" fill="#0e0e0e" />
        <rect width="7" height="3.5" fill="#2b2b2b" />
        <rect x="7" y="3.5" width="7" height="3.5" fill="#2b2b2b" />
        <rect y="7" width="3.5" height="7" fill="#1c1c1c" />
        <rect x="3.5" y="7" width="3.5" height="7" fill="#262626" />
        <rect x="7" y="10.5" width="7" height="3.5" fill="#2b2b2b" />
      </pattern>
      {/* Moves with the pointer (assembly-light.tsx), so the carbon parts catch the same light as the page surface. */}
      <radialGradient id="am-carbon-light" gradientUnits="userSpaceOnUse" cx="760" cy="220" r="320">
        <stop offset="0" stopColor="#fff6e0" stopOpacity=".42" />
        <stop offset=".45" stopColor="#c9a24d" stopOpacity=".12" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="am-sweep" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c9a24d" stopOpacity="0" />
        <stop offset=".42" stopColor="#ddb963" stopOpacity=".5" />
        <stop offset=".5" stopColor="#fff3d2" stopOpacity=".95" />
        <stop offset=".58" stopColor="#ddb963" stopOpacity=".5" />
        <stop offset="1" stopColor="#c9a24d" stopOpacity="0" />
      </linearGradient>
      {/* A broad, soft wash that trails the sweep's bright core on the final lock. */}
      <linearGradient id="am-sweep-soft" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#c9a24d" stopOpacity="0" />
        <stop offset=".5" stopColor="#c9a24d" stopOpacity=".38" />
        <stop offset="1" stopColor="#c9a24d" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="am-shadow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#000" stopOpacity=".9" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <mask id="am-bike-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="720">{mask}</mask>
    </defs>
  );
}
