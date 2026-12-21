import { proxyProductPhoto } from "@/lib/api/photo-proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Public gallery photo of a published product (GET /api/catalog/products/{slug}/images/{imageId}).
export async function GET(request: Request, { params }: { params: Promise<{ slug: string; imageId: string }> }) {
  const { slug, imageId } = await params;
  const valid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && /^[0-9a-fA-F]{24}$/.test(imageId);
  return proxyProductPhoto(request, "catalog.gallery_image", valid ? `/api/catalog/products/${slug}/images/${imageId}` : null);
}
