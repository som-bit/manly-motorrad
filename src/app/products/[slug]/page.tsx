import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/product-gallery";
import { catalogSearch, productPhotos, productPrice, productAvailability, readCatalogQuery, type PageQuery } from "@/lib/catalog";
import { getProduct } from "@/lib/catalog-client";
import { CatalogUnavailable } from "@/components/catalog-unavailable";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<PageQuery> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getProduct((await params).slug);
  return { title: result.status === "ok" ? `${result.data.name} | Manly Motorrad` : result.status === "not-found" ? "Part not found | Manly Motorrad" : "Part temporarily unavailable | Manly Motorrad" };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const result = await getProduct((await params).slug);
  if (result.status === "not-found") notFound();
  const backHref = `/catalog${catalogSearch(readCatalogQuery(await searchParams))}`;
  if (result.status !== "ok") return <main id="main-content" className="product-detail-page"><Link className="continue-browsing" href={backHref}>← Back to catalog</Link><CatalogUnavailable /></main>;
  const product = result.data;
  const { isSample } = product;
  const fitment = product.fitment;
  const unknownFitment = !fitment || fitment.status !== "known" || !fitment.entries.length || fitment.entries.some((entry) => !entry.years?.length || !entry.variant);
  return (
    <main id="main-content" className="product-detail-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href={backHref}>← Back to catalog</Link><span aria-hidden="true">/</span><span>{product.category}</span></nav>
      <div className="product-detail-grid">
        {product.photos.length ? <ProductGallery key={product.slug} photos={productPhotos(product)} /> : <div className="sample-gallery"><div className="product-visual">{product.mode === "preview" && <div aria-hidden="true" className={`part-shape ${product.illustration}`} />}<span className="placeholder-label">{isSample ? "Illustration · sample product" : "Photo unavailable"}</span></div></div>}
        <section className="product-detail-copy" aria-labelledby="product-title">
          <p className="eyebrow"><span className="accent-line" />{product.category}</p>
          <p className={`detail-badge ${isSample ? "sample-badge" : ""}`}>{isSample ? "ILLUSTRATIVE SAMPLE" : "MANLY MOTORRAD PART"}</p>
          <h1 id="product-title">{product.name}</h1>
          {product.description && <p className="detail-note">{product.description}</p>}
          {product.mode === "api" && <section className="detail-fitment" aria-label="Price and availability"><p className="product-price">{productPrice(product)}</p><p>{productAvailability(product)}</p>{product.availability === "made_to_order" && product.leadTime && <><p>Manufacturing lead time: {product.leadTime.minDays}–{product.leadTime.maxDays} days</p>{product.leadTime.note && <p className="detail-note">{product.leadTime.note}</p>}</>}</section>}
          <div className="detail-fitment"><h2>{isSample ? "Sample motorcycle fitment · unverified" : "Listed motorcycle models"}</h2>{fitment ? <ul>{fitment.entries.map((entry, index) => <li key={`${entry.model}-${index}`}>{entry.modelName} · {entry.years?.length ? entry.years.join(", ") : "Confirm model year"} · {entry.variant || "Confirm variant"}</li>)}</ul> : <ul>{product.models.map((model) => <li key={model}>{model}</li>)}</ul>}{fitment?.notes && <p className="detail-note">{fitment.notes}</p>}</div>
          <p className="detail-note">{isSample ? "This is a catalog sample. The product and motorcycle fitment have not been verified. It is not an available-to-order listing. Confirm model year and variant compatibility with Manly Motorrad before ordering." : unknownFitment ? "Model year or variant compatibility is not fully specified. Confirm fitment for your specific motorcycle with Manly Motorrad before ordering." : "Confirm compatibility with your specific motorcycle before ordering."}</p>
          {product.installationNotes && <section className="detail-fitment"><h2>Installation notes</h2><p className="detail-note">{product.installationNotes}</p></section>}
          {product.mode === "preview" && product.photos[0]?.credit.url && <a className="primary-link detail-source-action" href={product.photos[0].credit.url} target="_blank" rel="noreferrer">View the original post <span aria-hidden="true">↗</span></a>}
          <Link className="continue-browsing" href={backHref}>← Continue browsing your results</Link>
        </section>
      </div>
    </main>
  );
}
