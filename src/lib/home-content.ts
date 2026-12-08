import type { PartTileContent } from "@/data/site-content";

// Shapes home-page content for rendering. Copy and images live in src/data/site-content.ts.

type Facet = { value: string; name: string; count: number };
export type PartTile = PartTileContent & { href: string };

// Links a tile to its catalog category when the catalog has a matching one with parts in it.
export function partTiles(tiles: PartTileContent[], categories: Facet[]): PartTile[] {
  return tiles.map((tile) => {
    if (!tile.categoryMatch) return tile;
    const pattern = new RegExp(tile.categoryMatch, "i");
    const match = categories.find(({ name, count }) => count > 0 && pattern.test(name));
    return { ...tile, href: match ? `/catalog?category=${encodeURIComponent(match.value)}` : tile.href };
  });
}

export const supportedModels = (models: Facet[]) => models
  .filter(({ count }) => count > 0)
  .map(({ value, name, count }) => ({ name, count, href: `/catalog?model=${encodeURIComponent(value)}` }));
