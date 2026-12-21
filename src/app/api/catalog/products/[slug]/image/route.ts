import { proxyProductPhoto } from "@/lib/api/photo-proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const valid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
  return proxyProductPhoto(request, "catalog.image", valid ? `/api/catalog/products/${slug}/image` : null);
}
