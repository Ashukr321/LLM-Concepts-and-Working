import Shell from "@/components/Shell";
import { getContent } from "@/lib/content";
import { site } from "@/lib/site";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const nav = getContent().categories.map((c) => ({
    title: c.title,
    slug: c.slug,
    docs: c.docs.map((d) => ({ slug: d.slug, title: d.title, group: d.group })),
  }));
  return (
    <Shell siteName={site.shortName} nav={nav}>
      {children}
    </Shell>
  );
}
