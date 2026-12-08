// Shapes home-page content for rendering. Copy and images live in src/data/site-content.ts.

type Facet = { value: string; name: string; count: number };
export const supportedModels = (models: Facet[]) => models
  .filter(({ count }) => count > 0)
  .map(({ value, name, count }) => ({ name, count, href: `/catalog?model=${encodeURIComponent(value)}` }));
