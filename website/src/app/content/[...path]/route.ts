import path from "node:path";
import { getContent, readAsset } from "@/lib/content";

// Serves the repo's images and HTML visualizations at /content/<repo path>.
// Only files listed here are built; any other path is a 404.
export const dynamicParams = false;

const TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
};

export function generateStaticParams() {
  return getContent().assets.map((a) => ({ path: a.split("/") }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = (await params).path.map(decodeURIComponent).join("/");
  if (!getContent().assets.includes(rel)) return new Response("Not found", { status: 404 });
  return new Response(readAsset(rel), {
    headers: {
      "Content-Type": TYPES[path.extname(rel).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
