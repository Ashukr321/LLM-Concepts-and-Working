import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import ImageZoom from "@/components/ImageZoom";
import Markdown from "@/components/Markdown";
import { assetUrl, getContent, getDoc, imageName, titleCase } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string[] }> };

export function generateStaticParams() {
  return getContent().docs.map((d) => ({ slug: d.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = getDoc((await params).slug.join("/"));
  if (!doc) return {};
  const title = `${doc.title} — ${doc.category}`;
  const description = doc.description || `${doc.title}: ${site.description}`;
  return {
    title,
    description,
    alternates: { canonical: `/${doc.slug}` },
    openGraph: { type: "article", title, description, url: `/${doc.slug}`, siteName: site.name, section: doc.category },
  };
}

/** Groups "x-dark.svg" / "x-light.svg" into one figure that follows the theme. */
function figures(images: string[]) {
  const byName = new Map<string, { dark?: string; light?: string; plain?: string }>();
  for (const img of images) {
    const key = `${img.slice(0, img.lastIndexOf("/") + 1)}${imageName(img)}`;
    const f = byName.get(key) ?? {};
    const m = /[-_](dark|light)\.[^.]+$/i.exec(img);
    f[m ? (m[1].toLowerCase() as "dark" | "light") : "plain"] = img;
    byName.set(key, f);
  }
  return [...byName.entries()].map(([key, f]) => ({ caption: titleCase(imageName(key)), ...f }));
}

export default async function DocPage({ params }: Props) {
  const slug = (await params).slug.join("/");
  const doc = getDoc(slug);
  if (!doc) notFound();
  const { docs } = getContent();
  const i = docs.indexOf(doc);
  const prev = docs[i - 1];
  const next = docs[i + 1];

  return (
    <article className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-neutral-500">
        <Link href="/" className="hover:text-neutral-900 dark:hover:text-neutral-100">
          {site.shortName}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-neutral-700 dark:text-neutral-300">{doc.category}</span>
        {doc.group && (
          <>
            <ChevronRight className="size-3.5" />
            <span>{doc.group}</span>
          </>
        )}
        <ChevronRight className="size-3.5" />
        <span className="text-neutral-900 dark:text-neutral-100" aria-current="page">
          {doc.title}
        </span>
      </nav>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{doc.title}</h1>

      <div className="prose prose-neutral dark:prose-invert mt-6 max-w-none">
        {doc.body && <Markdown doc={doc} />}

        {doc.images.length > 0 && (
          <>
            {doc.body && <h2 id="diagrams">Diagrams</h2>}
            {figures(doc.images).map((f) => (
              <figure key={f.caption}>
                {/* eslint-disable @next/next/no-img-element */}
                {f.plain && <img src={assetUrl(f.plain)} alt={f.caption} />}
                {f.dark && <img src={assetUrl(f.dark)} alt={f.caption} className={f.light ? "hidden dark:block" : ""} />}
                {f.light && <img src={assetUrl(f.light)} alt={f.caption} className={f.dark ? "dark:hidden" : ""} />}
                {/* eslint-enable @next/next/no-img-element */}
                <figcaption className="text-center">{f.caption}</figcaption>
              </figure>
            ))}
          </>
        )}

        {doc.visualizations.map((v) => (
          <figure key={v} className="not-prose my-8">
            <iframe
              src={assetUrl(v)}
              sandbox="allow-scripts"
              title={titleCase(imageName(v))}
              className="h-[70vh] w-full rounded-lg border border-neutral-200 bg-white dark:border-neutral-800"
            />
            <figcaption className="mt-2 flex justify-between text-sm text-neutral-500">
              {titleCase(imageName(v))}
              <a href={assetUrl(v)} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-[var(--accent)]">
                Open full screen <Maximize2 className="size-3.5" />
              </a>
            </figcaption>
          </figure>
        ))}
      </div>

      <nav aria-label="Pagination" className="mt-12 grid gap-4 border-t border-neutral-200 pt-6 sm:grid-cols-2 dark:border-neutral-800">
        {prev ? <PageCard doc={prev} dir="prev" /> : <span />}
        {next && <PageCard doc={next} dir="next" />}
      </nav>
      <ImageZoom />
    </article>
  );
}

function PageCard({ doc, dir }: { doc: { slug: string; title: string; category: string }; dir: "prev" | "next" }) {
  return (
    <Link
      href={`/${doc.slug}`}
      className={`group rounded-xl border border-neutral-200 p-4 hover:border-[var(--accent)] dark:border-neutral-800 ${
        dir === "next" ? "text-right" : ""
      }`}
    >
      <span className={`flex items-center gap-1 text-xs text-neutral-500 ${dir === "next" ? "justify-end" : ""}`}>
        {dir === "prev" && <ChevronLeft className="size-3.5" />}
        {dir === "prev" ? "Previous" : "Next"} · {doc.category}
        {dir === "next" && <ChevronRight className="size-3.5" />}
      </span>
      <span className="mt-1 block font-medium group-hover:text-[var(--accent)]">{doc.title}</span>
    </Link>
  );
}
