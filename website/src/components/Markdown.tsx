import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import type { Element, ElementContent } from "hast";
import { resolveHref, type Doc } from "@/lib/content";

const text = (n: ElementContent | Element): string =>
  n.type === "text" ? n.value : "children" in n ? n.children.map(text).join("") : "";

// GitHub-style heading ids so links like 05-transformer-architecture.md#7-the-kv-cache land.
// shortcut: duplicate headings share an id (GitHub adds -1, -2); upgrade if a note repeats a heading it links to.
const headingId = (node?: Element) =>
  node
    ? text(node)
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, "")
        .replace(/\s/g, "-")
    : undefined;

type HeadingProps = React.ComponentProps<"h2"> & { node?: Element };
const h2 = ({ node, ...props }: HeadingProps) => <h2 id={headingId(node)} {...props} />;
const h3 = ({ node, ...props }: HeadingProps) => <h3 id={headingId(node)} {...props} />;
const h4 = ({ node, ...props }: HeadingProps) => <h4 id={headingId(node)} {...props} />;

const elements = (n: Element) => n.children.filter((c): c is Element => c.type === "element");
const prop = (n: Element | undefined, key: string) => (n ? String(n.properties[key] ?? "") : "");

export default function Markdown({ doc }: { doc: Doc }) {
  const components: Components = {
    a: ({ node, href, ...props }) => {
      const to = href === undefined ? href : resolveHref(doc, href);
      if (to === null) return <span>{props.children}</span>;
      if (to?.startsWith("/") && !to.startsWith("/content/")) return <Link href={to} {...props} />;
      const external = to && /^https?:/.test(to);
      return <a href={to} {...props} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} />;
    },
    img: ({ node, src, alt, ...props }) => {
      const to = typeof src === "string" ? resolveHref(doc, src) : null;
      if (!to) return alt ? <span>{alt}</span> : null;
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={to} alt={alt ?? ""} {...props} />;
    },
    // <picture> with a prefers-color-scheme:dark <source> follows the site's theme toggle, not the OS
    picture: ({ node, children }) => {
      const kids = node ? elements(node) : [];
      const dark = kids.find((k) => k.tagName === "source" && /dark/.test(prop(k, "media")));
      const img = kids.find((k) => k.tagName === "img");
      const darkSrc = resolveHref(doc, prop(dark, "srcSet").split(/[\s,]/)[0]);
      const lightSrc = resolveHref(doc, prop(img, "src"));
      if (!darkSrc || !lightSrc) return <picture>{children}</picture>;
      const alt = prop(img, "alt");
      return (
        <>
          {/* eslint-disable @next/next/no-img-element */}
          <img src={lightSrc} alt={alt} className="dark:hidden" />
          <img src={darkSrc} alt={alt} className="hidden dark:block" />
          {/* eslint-enable @next/next/no-img-element */}
        </>
      );
    },
    source: ({ node, srcSet, ...props }) => (
      <source srcSet={srcSet?.split(",").map((c) => c.trim().replace(/^\S+/, (u) => resolveHref(doc, u) ?? u)).join(", ")} {...props} />
    ),
    table: ({ node, ...props }) => (
      <div className="overflow-x-auto">
        <table {...props} />
      </div>
    ),
    h2,
    h3,
    h4,
  };

  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={components}>
      {doc.body}
    </ReactMarkdown>
  );
}
