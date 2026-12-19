// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getContent, getDoc, loadContent, resolveHref } from "@/lib/content";

const content = getContent();
const pages = (img: string) =>
  content.docs.filter((d) => d.images.includes(img) || d.body.includes(path.posix.basename(img)));

describe("content loader (real notes)", () => {
  it("has unique, URL-safe slugs and a title on every doc", () => {
    const slugs = content.docs.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const d of content.docs) {
      expect(d.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/);
      expect(d.title.trim()).not.toBe("");
    }
  });

  it("puts the root README first as Overview", () => {
    expect(content.docs[0]).toMatchObject({ file: "README.md", title: "Overview" });
  });

  it("puts every chapter in docs/ on a page", () => {
    const chapters = fs.readdirSync(path.join(content.root, "docs")).filter((f) => f.endsWith(".md"));
    for (const f of chapters) expect(content.docs.some((d) => d.file === `docs/${f}`)).toBe(true);
  });

  it("returns undefined for a missing doc", () => {
    expect(getDoc("getting-started/does-not-exist")).toBeUndefined();
  });

  it("titles no doc 'Concept'", () => {
    expect(content.docs.some((d) => d.title === "Concept")).toBe(false);
  });

  it("rewrites note links to doc URLs and drops links to missing notes", () => {
    const overview = content.docs[0];
    expect(resolveHref(overview, "docs/04-tokenization.md")).toBe("/how-llms-work/tokenization");
    expect(resolveHref(overview, "docs/05-transformer-architecture.md#7-the-kv-cache")).toBe(
      "/how-llms-work/transformer-architecture#7-the-kv-cache",
    );
    expect(resolveHref(overview, "docs/nope.md")).toBeNull();
    expect(resolveHref(overview, "LICENSE")).toBeNull();
    expect(resolveHref(overview, "https://example.com")).toBe("https://example.com");
  });

  it("shows every repo image on at least one page", () => {
    const images = content.assets.filter((a) => !a.endsWith(".html"));
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) expect(pages(img), img).not.toHaveLength(0);
  });

  it("shows numbered diagrams on the chapter with the same number", () => {
    const transformer = getDoc("how-llms-work/transformer-architecture")!;
    const placed = content.assets.filter((a) => /\/05-[^/]+\.svg$/.test(a));
    expect(placed.length).toBeGreaterThan(0);
    for (const img of placed) expect(pages(img)).toContain(transformer);
  });

  it("serves no file from website/, .git or .claude", () => {
    for (const a of content.assets) expect(a).not.toMatch(/^(website|\.git|\.claude)\//);
  });
});

describe("content loader (fixture)", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "notes-"));
  const write = (rel: string, body = "") => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  };
  write("README.md", "# Notes\n\nIntro paragraph that is long enough to count.");
  write("docs/01-basics.md", "# Basics\n\n![flow](../img/flow%20chart.svg)");
  write("docs/02-validation-vs-escaping.md", "");
  write("docs/03-guide/README.md", "# A heading for the guide folder\n\nBody text for the guide folder.");
  write("docs/03-guide/concept.md", "Some concept text without a heading at all.");
  write("img/flow chart.svg", "<svg/>");
  write("img/validation.svg", "<svg/>");
  write("gallery/orphan.png", "x");
  write("docs/03-guide/viz.html", "<p>hi</p>");
  write("website/package.json", "{}");
  const c = loadContent(root);
  const doc = (file: string) => c.docs.find((d) => d.file === file)!;

  it("maps a README to its folder and names concept.md after the folder", () => {
    expect(doc("docs/03-guide/README.md").slug).toBe("getting-started/guide");
    expect(doc("docs/03-guide/README.md").title).toBe("Guide");
    expect(doc("docs/03-guide/concept.md").title).toBe("Guide");
    expect(doc("docs/03-guide/concept.md").group).toBe("Guide");
  });

  it("marks empty files as still being written", () => {
    expect(doc("docs/02-validation-vs-escaping.md").body).toMatch(/still being written/);
  });

  it("places images by link, by file name and by folder", () => {
    expect(doc("docs/01-basics.md").images).toEqual([]); // linked in the body, not auto-placed
    expect(doc("docs/02-validation-vs-escaping.md").images).toContain("img/validation.svg");
    const gallery = c.docs.find((d) => d.dir === "gallery" && d.file === "");
    expect(gallery?.images).toEqual(["gallery/orphan.png"]);
  });

  it("embeds HTML next to a README and never serves website/", () => {
    expect(doc("docs/03-guide/README.md").visualizations).toEqual(["docs/03-guide/viz.html"]);
    expect(c.assets.some((a) => a.startsWith("website/"))).toBe(false);
  });
});
