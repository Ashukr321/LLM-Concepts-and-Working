import fs from "node:fs";
import path from "node:path";

// Reads the repo's markdown notes at build time. Every page is prerendered,
// so the server never needs these files at runtime.

export type Doc = {
  slug: string; // "how-llms-work/tokenization"
  file: string; // repo-relative source path, "" for an image-only folder page
  dir: string; // repo-relative folder the doc lives in
  title: string;
  description: string;
  body: string; // markdown without the H1
  category: string;
  categorySlug: string;
  group?: string;
  images: string[]; // repo-relative images auto-placed on this page
  visualizations: string[]; // repo-relative .html files embedded on this page
};

export type Category = { title: string; slug: string; docs: Doc[] };

export type Content = {
  root: string;
  categories: Category[];
  docs: Doc[];
  assets: string[]; // repo-relative files servable under /content/
};

// The notes are one flat docs/ folder, so categories follow the README's
// suggested reading order, matched on the number prefix of the first path
// segment under the top folder (docs/04-tokenization.md → 4).
// An unnumbered doc lands in the first category, a numbered one past every range in the last.
const CATEGORIES = [
  { title: "Getting Started", from: 1, to: 3 },
  { title: "How LLMs Work", from: 4, to: 10 },
  { title: "LLMs in Practice", from: 11, to: 99 },
];

const SKIP_DIRS = new Set(["website", "node_modules", ".git", ".claude", ".next", ".vercel"]);
const IMAGE_EXT = new Set([".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif"]);
export const ASSET_EXT = new Set([...IMAGE_EXT, ".html"]);
// Images that belong to no page. Empty: every image in this repo is shown.
const IGNORED_IMAGES: string[] = [];
const ACRONYMS = ["SVG", "LLM", "LLMs", "API", "APIs", "RAG", "KV", "BPE", "MoE", "RLHF", "DPO", "SFT", "AI", "GPT", "BERT", "FAQ"];

export const EMPTY_BODY = "_This topic is still being written._";

const stripNumber = (name: string) => name.replace(/^\d+[-_.\s]*/, "");
const numberOf = (name: string) => {
  const m = /^(\d+)/.exec(name);
  return m ? Number(m[1]) : undefined;
};
export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
// "05-transformer-block-dark.svg" → "05-transformer-block"
export const imageName = (f: string) => path.posix.basename(f).replace(/\.[^.]+$/, "").replace(/[-_](dark|light)$/i, "");
// Folder names that say nothing about the content; an image-only page is named after the folder above.
const GENERIC_DIRS = new Set(["svg", "png", "img", "images", "assets", "static"]);
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

export function titleCase(name: string) {
  const t = stripNumber(name.replace(/\.[^.]+$/, ""))
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => {
      const acr = ACRONYMS.find((a) => a.toLowerCase() === w.toLowerCase());
      return acr ?? w[0].toUpperCase() + w.slice(1);
    })
    .join(" ");
  return t || name;
}

type Walked = { md: string[]; images: string[]; html: string[]; dirs: string[] };

function walk(root: string): Walked {
  const out: Walked = { md: [], images: [], html: [], dirs: [] };
  const visit = (rel: string) => {
    out.dirs.push(rel);
    const entries = fs
      .readdirSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ root, rel), { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
    for (const e of entries) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name) && !e.name.startsWith(".")) visit(r);
        continue;
      }
      const ext = path.extname(e.name).toLowerCase();
      if (ext === ".md") out.md.push(r);
      else if (IMAGE_EXT.has(ext)) out.images.push(r);
      else if (ext === ".html") out.html.push(r);
    }
  };
  visit("");
  return out;
}

const isReadme = (f: string) => path.posix.basename(f).toLowerCase() === "readme.md";

/** README first, then files, then sub-folders (depth-first). */
function orderFiles(files: string[]) {
  const key = (f: string) =>
    f
      .split("/")
      .map((seg, i, all) => {
        const last = i === all.length - 1;
        // prefix: 0 = README, 1 = file, 2 = folder
        return `${last ? (isReadme(f) ? 0 : 1) : 2}${seg.toLowerCase()}`;
      })
      .join("/");
  return [...files].sort((a, b) => key(a).localeCompare(key(b), "en", { numeric: true }));
}

/** Strips fenced code so regexes don't match inside code blocks. */
const withoutCode = (md: string) => md.replace(/^(```|~~~)[\s\S]*?^\1/gm, "");

function extractTitle(md: string): { h1?: string; body: string } {
  const lines = md.split(/\r?\n/);
  let fence = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^(```|~~~)/.test(lines[i])) fence = !fence;
    const m = !fence && /^#\s+(.+?)\s*#*\s*$/.exec(lines[i]);
    if (m) return { h1: m[1], body: [...lines.slice(0, i), ...lines.slice(i + 1)].join("\n") };
  }
  return { body: md };
}

function plain(md: string) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractDescription(body: string) {
  for (const para of withoutCode(body).split(/\n\s*\n/)) {
    const p = para.trim();
    // skip headings, html, tables, images, quotes, lists, rules and "Back: … · Next: …" nav lines
    if (!p || /^(#|<|\||!\[|>|[-*+]\s|\d+\.\s|---|===|(Back|Next):)/.test(p)) continue;
    const text = plain(p);
    if (text.length < 20) continue;
    if (text.length <= 160) return text;
    return text.slice(0, 157).replace(/\s+\S*$/, "") + "…";
  }
  return "";
}

/** Repo-relative paths of local images linked from markdown or raw <img>. */
function linkedImages(body: string, dir: string, images: Set<string>) {
  const found: string[] = [];
  const md = withoutCode(body);
  const refs = [
    ...[...md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1]),
    ...[...md.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]),
    // <picture><source srcset="a.svg 1x, b.svg 2x">
    ...[...md.matchAll(/\bsrcset\s*=\s*["']([^"']+)["']/gi)].flatMap((m) => m[1].split(",").map((c) => c.trim().split(/\s+/)[0])),
  ];
  for (const ref of refs) {
    const r = resolveRelative(dir, ref);
    if (r && images.has(r)) found.push(r);
  }
  return found;
}

/** Resolves a relative link from a folder to a repo-relative path, or undefined for external/absolute links. */
export function resolveRelative(dir: string, href: string) {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(href)) return undefined;
  let p = href.split(/[?#]/)[0];
  try {
    p = decodeURIComponent(p);
  } catch {
    /* keep raw */
  }
  const joined = path.posix.normalize(path.posix.join(dir || ".", p));
  return joined.startsWith("..") ? undefined : joined;
}

export function loadContent(root: string): Content {
  const w = walk(root);
  const imageSet = new Set(w.images);
  const read = (f: string) =>
    fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ root, f), "utf8");

  const cats = CATEGORIES.map((c) => ({ title: c.title, slug: slugify(c.title), docs: [] as Doc[] }));
  const categoryOf = (segments: string[]) => {
    const n = segments.length > 1 ? numberOf(segments[1]) : undefined;
    if (n === undefined) return cats[0];
    const i = CATEGORIES.findIndex((c) => n >= c.from && n <= c.to);
    return cats[i === -1 ? cats.length - 1 : i];
  };

  const linked = new Set<string>();
  const docs: Doc[] = [];
  const makeDoc = (file: string, dir: string): Doc => {
    const segs = dir ? dir.split("/") : [];
    const isRoot = file === "README.md" && dir === "";
    const cat = isRoot ? cats[0] : categoryOf([...segs, path.posix.basename(file || dir)]);
    // segs[0] is the top folder (docs/); deeper folders are sidebar groups and slug parts.
    const inner = segs.slice(1);
    const readme = file === "" || isReadme(file);
    const named = file ? segs : segs.filter((s) => !GENERIC_DIRS.has(s.toLowerCase()));
    const name = readme ? (file ? inner.at(-1) : undefined) ?? named.at(-1) ?? segs.at(-1) ?? "overview" : path.posix.basename(file, ".md");
    const raw = file ? read(file) : "";
    const found = extractTitle(raw);
    const h1 = found.h1 && found.h1.length <= 60 ? found.h1 : undefined;
    const body = h1 ? found.body : raw; // a long H1 stays in the body
    const byFolder = readme || /^concept\.md$/i.test(path.posix.basename(file));
    const folderName = inner.at(-1) ?? segs.at(-1) ?? name;
    const title = isRoot ? "Overview" : byFolder ? titleCase(readme ? name : folderName) : h1 ?? titleCase(name);
    const slugParts = !file ? [name] : readme ? (inner.length ? inner : [name]) : [...inner, name];
    if (raw) linkedImages(body, dir, imageSet).forEach((i) => linked.add(i));
    const groupDirs = readme ? inner.slice(0, -1) : inner;
    return {
      slug: [cat.slug, ...slugParts.map((s) => slugify(stripNumber(s)) || slugify(s))].join("/"),
      file,
      dir,
      title,
      description: extractDescription(body),
      body: body.trim() ? body : file ? EMPTY_BODY : "",
      category: cat.title,
      categorySlug: cat.slug,
      group: groupDirs.length ? groupDirs.map(titleCase).join(" › ") : undefined,
      images: [],
      visualizations: [],
    };
  };

  for (const file of orderFiles(w.md)) docs.push(makeDoc(file, path.posix.dirname(file) === "." ? "" : path.posix.dirname(file)));

  // Auto-place images that no markdown links. First by name: a numbered image
  // goes to the doc with the same number (05-transformer-block.svg → 05-….md),
  // otherwise every word of the image name must appear in the doc's file name.
  const unplaced: string[] = [];
  for (const img of w.images) {
    if (linked.has(img) || IGNORED_IMAGES.includes(img)) continue;
    const name = imageName(img);
    const num = numberOf(name);
    const imgWords = words(name);
    const byName = docs.filter((d) => {
      const base = path.posix.basename(d.file || d.dir);
      if (!d.file || isReadme(d.file)) return false;
      if (num !== undefined) return numberOf(base) === num;
      const fileWords = new Set(words(base));
      return imgWords.length > 0 && imgWords.every((x) => fileWords.has(x));
    });
    byName.forEach((t) => t.images.push(img));
    if (!byName.length) unplaced.push(img);
  }

  // A folder with images but no markdown gets its own page for the images placed nowhere else.
  const mdDirs = new Set(docs.map((d) => d.dir));
  for (const dir of w.dirs) {
    if (dir && !mdDirs.has(dir) && unplaced.some((i) => path.posix.dirname(i) === dir)) docs.push(makeDoc("", dir));
  }

  for (const img of unplaced) {
    let targets: Doc[] = [];
    {
      // nearest doc in the image's folder, else the nearest parent folder (README preferred)
      for (let dir = path.posix.dirname(img); ; dir = path.posix.dirname(dir)) {
        const d = dir === "." ? "" : dir;
        const here = docs.filter((x) => x.dir === d);
        const pick = here.find((x) => x.file === "" || isReadme(x.file)) ?? here[0];
        if (pick) {
          targets = [pick];
          break;
        }
        if (!d) break;
      }
    }
    targets.forEach((t) => t.images.push(img));
  }

  // HTML visualizations next to a README.
  for (const html of w.html) {
    const dir = path.posix.dirname(html) === "." ? "" : path.posix.dirname(html);
    docs.find((d) => d.dir === dir && (d.file === "" || isReadme(d.file)))?.visualizations.push(html);
  }

  for (const d of docs) cats.find((c) => c.slug === d.categorySlug)!.docs.push(d);
  const categories = cats.filter((c) => c.docs.length);
  return {
    root,
    categories,
    docs: categories.flatMap((c) => c.docs),
    assets: [...w.images, ...w.html].filter((a) => !IGNORED_IMAGES.includes(a)),
  };
}

let cached: Content | undefined;
export function getContent() {
  cached ??= loadContent(process.env.CONTENT_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), ".."));
  return cached;
}

export const getDoc = (slug: string) => getContent().docs.find((d) => d.slug === slug);

/** Maps a link inside a doc to a site URL; null means "render as plain text". */
export function resolveHref(doc: Doc, href: string): string | null {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) return href;
  const target = resolveRelative(doc.dir, href);
  if (!target) return href.startsWith("/") ? href : null;
  const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
  const { docs, assets } = getContent();
  if (target.toLowerCase().endsWith(".md")) {
    const to = docs.find((d) => d.file === target);
    return to ? `/${to.slug}${hash}` : null;
  }
  if (assets.includes(target)) return assetUrl(target);
  const folder = docs.find((d) => d.dir === target && (d.file === "" || isReadme(d.file)));
  return folder ? `/${folder.slug}${hash}` : null;
}

export const assetUrl = (rel: string) => "/content/" + rel.split("/").map(encodeURIComponent).join("/");

export function readAsset(rel: string) {
  return fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ getContent().root, rel));
}
