import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getContent } from "@/lib/content";
import { site } from "@/lib/site";

export default function Home() {
  const { categories, docs } = getContent();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
      <section className="border-b border-neutral-200 pb-10 dark:border-neutral-800">
        <span className="inline-block rounded-full border border-neutral-200 px-3 py-1 text-xs font-medium text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
          {docs.length} topics · {categories.length} categories
        </span>
        <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">{site.name}</h1>
        <p className="mt-4 max-w-2xl text-lg text-neutral-600 dark:text-neutral-400">{site.description}</p>
        <Link
          href={`/${docs[0].slug}`}
          className="mt-7 inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Start reading <ArrowRight className="size-4" />
        </Link>
      </section>
      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Categories">
        {categories.map((c) => (
          <div key={c.slug} className="rounded-xl border border-neutral-200 p-5 dark:border-neutral-800 dark:bg-neutral-900/40">
            <h2 className="font-semibold">{c.title}</h2>
            <ul className="mt-3 space-y-1.5">
              {c.docs.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/${d.slug}`}
                    className="text-sm text-neutral-600 hover:text-[var(--accent)] dark:text-neutral-400"
                  >
                    {d.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
