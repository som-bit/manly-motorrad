export const CHASSIS = ["rear-wheel", "front-wheel", "frame", "engine"] as const;

// Fitting order and starting offsets in the artwork's viewBox units.
export const FITTING_ORDER = [
  { id: "exhaust", label: "exhaust", x: -148, y: 65, angle: -8 },
  { id: "front-end", label: "front end", x: 145, y: -70, angle: 9 },
  { id: "tank", label: "tank", x: 58, y: -142, angle: 8 },
  { id: "seat", label: "seat", x: -38, y: -155, angle: -10 },
  { id: "tail-panel", label: "tail panel", x: -118, y: -90, angle: -13 },
  { id: "rear-hugger", label: "rear hugger", x: -164, y: -48, angle: -17 },
  { id: "front-fender", label: "front fender", x: 130, y: -125, angle: 15 },
] as const;
