/**
 * JS mirror of two palette colours, for APIs that cannot read CSS variables: the viewport
 * theme-color meta tag and the Razorpay checkout theme. The source of truth is src/styles/tokens.css;
 * change both together.
 */
export const BRAND_HEX = {
  carbon: "#0d0d0d",
  brass: "#b08d57",
} as const;
