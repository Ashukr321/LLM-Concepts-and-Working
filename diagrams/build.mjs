#!/usr/bin/env node
// Turns diagrams/src/*.txt into light and dark SVGs in diagrams/svg/ with Archify.
// Archify is not a dependency: clone https://github.com/tt-a1i/archify anywhere and pass its path.
//   node diagrams/build.mjs <path-to-archify-clone>      (or set ARCHIFY_DIR)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(here, 'src');
const outDir = path.join(here, 'svg');

// Source format, one item per line ('#' starts a comment):
//   lifecycle: Title    architecture: Title    cycle: Title
//   main: a b c               lifecycle main path, or the cycle's steps clockwise from the top; consecutive steps get arrows
//   id type Label | sublabel  a state (lifecycle) or component (architecture)
//   a > b : label             extra arrow, or a label for a main-path arrow; '~>' draws it dashed
//   a > b [bottom left]       architecture only: the sides the arrow leaves and enters
//   group Label: a b c        architecture only: a labelled boundary
//   doc a: docs/x.md          architecture only: the page a node stands for (checked by the test)
//   pos a: x y [w h]          architecture only: fixed position and size; with any pos the layout is manual
//   icon name: a b c          architecture only: an Archify icon (or none) for these nodes
//   legend: hidden            architecture only: hide the legend when node colors carry no type meaning
//   center Line one | line two     cycle only: the name written in the middle
export function parse(text) {
  const d = { nodes: [], edges: [], main: [], groups: [], docs: {}, pos: {}, center: [], icons: {} };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    let m;
    if ((m = line.match(/^(lifecycle|architecture|cycle):\s*(.+)$/))) [d.type, d.title] = [m[1], m[2]];
    else if ((m = line.match(/^main:\s*(.+)$/))) d.main = m[1].split(/\s+/);
    else if ((m = line.match(/^group\s+(.+?):\s*(.+)$/))) d.groups.push({ label: m[1], ids: m[2].split(/\s+/) });
    else if ((m = line.match(/^doc\s+(\S+):\s*(\S+)$/))) d.docs[m[1]] = m[2];
    else if ((m = line.match(/^pos\s+(\S+):\s*(-?\d+)\s+(-?\d+)(?:\s+(\d+)\s+(\d+))?$/))) d.pos[m[1]] = [+m[2], +m[3], +(m[4] || 170), +(m[5] || 60)];
    else if ((m = line.match(/^icon\s+(\S+):\s*(.+)$/))) for (const id of m[2].split(/\s+/)) d.icons[id] = m[1];
    else if ((m = line.match(/^legend:\s*(\S+)$/))) d.legend = m[1];
    else if ((m = line.match(/^center\s+(.+)$/))) d.center = m[1].split('|').map(t => t.trim());
    else if ((m = line.match(/^(\S+)\s+(~?>)\s+(\S+)(?:\s+\[(\w+)\s+(\w+)\])?(?:\s*:\s*(.+))?$/))) {
      d.edges.push({ from: m[1], to: m[3], dashed: m[2] === '~>', fromSide: m[4], toSide: m[5], label: m[6] });
    }
    else if ((m = line.match(/^(\S+)\s+(\S+)\s+([^|]+?)(?:\s*\|\s*(.+))?$/))) d.nodes.push({ id: m[1], type: m[2], label: m[3], sublabel: m[4] });
    else throw new Error(`Cannot read line: ${raw}`);
  }
  if (!d.type) throw new Error('First line must be "lifecycle: Title", "architecture: Title" or "cycle: Title"');
  if (d.type === 'cycle' && (d.main.length < 3 || d.main.length > 8)) throw new Error(`A cycle needs 3 to 8 steps: "${d.title}"`);
  const ids = new Set(d.nodes.map(n => n.id));
  for (const id of [...d.main, ...Object.keys(d.icons), ...d.edges.flatMap(e => [e.from, e.to]), ...d.groups.flatMap(g => g.ids)]) {
    if (!ids.has(id)) throw new Error(`Unknown id "${id}" in "${d.title}"`);
  }
  return d;
}

function edgesOf(d) {
  const edges = [];
  for (let i = 1; i < d.main.length; i++) edges.push({ from: d.main[i - 1], to: d.main[i] });
  if (d.type === 'cycle') edges.push({ from: d.main.at(-1), to: d.main[0] });
  for (const e of d.edges) {
    const same = edges.find(x => x.from === e.from && x.to === e.to);
    if (same) Object.assign(same, e); else edges.push(e);
  }
  return edges;
}

export function toArchify(d, name) {
  const edges = edgesOf(d);
  const link = (e, i) => ({
    id: `e${i + 1}`, from: e.from, to: e.to,
    ...(e.label && { label: e.label }),
    ...(e.dashed && { variant: 'dashed' }),
  });
  const node = n => ({ id: n.id, type: n.type, label: n.label, ...(n.sublabel && { sublabel: n.sublabel }) });
  const meta = { title: d.title, output: `${name}.html`, feedback_links: false };
  if (d.type === 'lifecycle') {
    return { schema_version: 3, diagram_type: 'lifecycle', meta, mainPath: d.main, states: d.nodes.map(node), transitions: edges.map(link) };
  }
  const manual = Object.keys(d.pos).length > 0;
  return {
    schema_version: 1, diagram_type: 'architecture', meta: { ...meta, ...(d.legend && { legend: { mode: d.legend } }) },
    ...(!manual && { layout: { mode: 'auto' } }),
    components: d.nodes.map(n => ({ ...node(n), ...(d.icons[n.id] && { icon: d.icons[n.id] }), ...(manual && { pos: d.pos[n.id].slice(0, 2), size: d.pos[n.id].slice(2) }) })),
    ...(d.groups.length && { boundaries: d.groups.map(g => ({ kind: 'region', label: g.label, wraps: g.ids })) }),
    connections: edges.map((e, i) => ({ ...link(e, i), ...(e.fromSide && { fromSide: e.fromSide, toSide: e.toSide }) })),
  };
}

// Drops the parts of Archify's SVG export a static image never uses:
// CSS rules for other presets, themes and absent classes, and font subsets for scripts the text doesn't contain.
export function clean(svg) {
  const body = svg.replace(/<style[\s\S]*?<\/style>/g, '');
  const classes = new Set([...body.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)));
  const text = [...body.matchAll(/>([^<]+)</g)].map(m => m[1]).join('') + body.match(/<title[^>]*>([^<]*)/)?.[1];
  const codepoints = new Set([...text.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))].map(c => c.codePointAt(0)));
  const fontUsed = range => range.split(',').some(r => {
    const [lo, hi = lo] = r.trim().slice(2).split('-').map(h => parseInt(h, 16));
    for (const c of codepoints) if (c >= lo && c <= hi) return true;
    return false;
  });
  // A simple selector is live when every class and attribute test in it can match this SVG.
  const live = sel => {
    sel = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
    for (const m of sel.matchAll(/:is\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) {
      if (!splitTop(m[1]).some(live)) return false;
    }
    sel = sel.replace(/:is\((?:[^()]|\([^()]*\))*\)/g, '');
    for (const m of sel.matchAll(/\.([A-Za-z_][\w-]*)/g)) if (!classes.has(m[1])) return false;
    for (const m of sel.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
      if (!new RegExp(`\\s${m[1]}${m[2] === undefined ? '[=\\s/>]' : `="${m[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`}`).test(body)) return false;
    }
    return true;
  };
  const cleanCss = css => {
    let out = '';
    let i = 0;
    while (i < css.length) {
      const open = css.indexOf('{', i);
      if (open < 0) break;
      const head = css.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      const close = matching(css, open);
      const inner = css.slice(open + 1, close);
      if (head.startsWith('@font-face')) {
        const range = inner.match(/unicode-range:\s*([^;]+)/);
        if (!out.includes('Open Font License')) out += '/* JetBrains Mono, SIL Open Font License 1.1: see JetBrainsMono-OFL.txt */\n';
        if (!range || fontUsed(range[1])) out += `${head} {${inner}}\n`;
      } else if (head.startsWith('@keyframes')) {
        // a static export has no animation
      } else if (head.startsWith('@')) {
        const kept = cleanCss(inner);
        if (kept.trim()) out += `${head} {\n${kept}}\n`;
      } else {
        const selectors = splitTop(head).filter(live);
        if (selectors.length) out += `${selectors.join(', ')} {${inner}}\n`;
      }
      i = close + 1;
    }
    return out;
  };
  return svg
    .replace(/<style([^>]*)>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/style>/g, (_, attrs, css) => {
      const kept = cleanCss(css);
      return kept.trim() ? `<style${attrs}><![CDATA[\n${kept}]]></style>` : '';
    })
    .replace(/\n\s*\n/g, '\n');
}

// Archify has no circular layout, so a cycle is drawn here: steps clockwise from the top, arcs between them,
// the name in the middle. Colors and font come from an Archify export of the same theme (`archifySvg`).
export function cycleSvg(d, archifySvg) {
  const vars = Object.fromEntries([...archifySvg.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  const fonts = (archifySvg.match(/@font-face\s*{[^}]*}/g) || []).join('\n');
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const W = 760, R = 230, bw = 200, bh = 58, cx = W / 2, cy = 40 + R + bh / 2;
  const byId = Object.fromEntries(d.nodes.map(n => [n.id, n]));
  const angle = k => (-90 + (360 * k) / d.main.length) * Math.PI / 180;
  const H = Math.ceil(cy + bh / 2 + 40 + R * Math.max(...d.main.map((_, k) => Math.sin(angle(k)))));
  const at = a => [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  const box = k => { const [x, y] = at(angle(k)); return [x - bw / 2, y - bh / 2, bw, bh]; };
  const inside = ([x, y], [bx, by, w, h], pad) => x > bx - pad && x < bx + w + pad && y > by - pad && y < by + h + pad;
  const f = n => n.toFixed(1);
  const step = Math.PI / 720;
  let arcs = '', labels = '';
  for (const e of edgesOf(d)) {
    const i = d.main.indexOf(e.from), j = d.main.indexOf(e.to);
    let a0 = angle(i), a1 = angle(j);
    if (a1 <= a0) a1 += 2 * Math.PI;
    while (inside(at(a0), box(i), 6)) a0 += step;
    while (inside(at(a1), box(j), 4)) a1 -= step;
    const [x0, y0] = at(a0), [x1, y1] = at(a1);
    const kind = e.dashed ? 'dashed' : 'emphasis';
    arcs += `<path data-from="${e.from}" data-to="${e.to}" d="M${f(x0)} ${f(y0)} A${R} ${R} 0 0 1 ${f(x1)} ${f(y1)}" fill="none" stroke="var(--arrow-${kind})" stroke-width="1.6"${e.dashed ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#head-${kind})"/>\n`;
    if (e.label) {
      const m = (a0 + a1) / 2, [lx, ly] = [cx + (R + 22) * Math.cos(m), cy + (R + 22) * Math.sin(m)];
      labels += `<text x="${f(lx)}" y="${f(ly + 4)}" text-anchor="${Math.cos(m) < -0.2 ? 'end' : Math.cos(m) > 0.2 ? 'start' : 'middle'}" font-size="11" fill="var(--arrow-${kind})">${esc(e.label)}</text>\n`;
    }
  }
  const nodes = d.main.map((id, k) => {
    const [x, y] = box(k), n = byId[id];
    const lines = n.sublabel
      ? `<text x="${f(x + bw / 2)}" y="${f(y + 24)}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">${esc(n.label)}</text><text x="${f(x + bw / 2)}" y="${f(y + 41)}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${esc(n.sublabel)}</text>`
      : `<text x="${f(x + bw / 2)}" y="${f(y + bh / 2 + 4)}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text)">${esc(n.label)}</text>`;
    return `<g data-node="${id}" data-box="${[x, y, bw, bh].map(f).join(' ')}"><rect x="${f(x)}" y="${f(y)}" width="${bw}" height="${bh}" rx="10" fill="var(--frontend-card-fill)" stroke="var(--frontend-stroke)" stroke-width="1.4"/>${lines}</g>`;
  }).join('\n');
  const [name = d.title, sub] = d.center;
  const head = kind => `<marker id="head-${kind}" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0 0, 10 3.5, 0 7" fill="var(--arrow-${kind})"/></marker>`;
  const palette = ['bg', 'text', 'text-muted', 'arrow-emphasis', 'arrow-dashed', 'frontend-card-fill', 'frontend-stroke'].map(k => `--${k}: ${vars[k]};`).join(' ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t">
<title id="t">${esc(d.title)}: ${d.main.map(id => esc(byId[id].label)).join(', ')}, then back to ${esc(byId[d.main[0]].label)}</title>
<style><![CDATA[
/* JetBrains Mono, SIL Open Font License 1.1: see JetBrainsMono-OFL.txt */
${fonts}
svg { ${palette} font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
]]></style>
<defs>${head('emphasis')}${head('dashed')}</defs>
<rect width="${W}" height="${H}" fill="var(--bg)"/>
<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)">${esc(name)}</text>
${sub ? `<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" fill="var(--text-muted)">${esc(sub)}</text>` : ''}
${arcs}${labels}${nodes}
</svg>
`;
}

function matching(s, open) {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}' && --depth === 0) return i;
  }
  throw new Error('Unbalanced CSS');
}

function splitTop(list) {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '(') depth++;
    else if (list[i] === ')') depth--;
    else if (list[i] === ',' && depth === 0) { parts.push(list.slice(start, i).trim()); start = i + 1; }
  }
  parts.push(list.slice(start).trim());
  return parts.filter(Boolean);
}

function main() {
  const archifyDir = process.argv[2] || process.env.ARCHIFY_DIR;
  const cli = archifyDir && path.join(archifyDir, 'archify', 'bin', 'archify.mjs');
  if (!cli || !fs.existsSync(cli)) {
    console.error('Usage: node diagrams/build.mjs <path-to-archify-clone>   (git clone https://github.com/tt-a1i/archify)');
    process.exit(1);
  }
  const only = process.argv.slice(3);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-diagrams-'));
  fs.mkdirSync(outDir, { recursive: true });
  try {
    const sources = fs.readdirSync(srcDir).filter(f => f.endsWith('.txt')).sort()
      .map(file => ({ name: path.basename(file, '.txt'), d: parse(fs.readFileSync(path.join(srcDir, file), 'utf8')) }));
    for (const { name, d } of sources) {
      if (only.length && !only.includes(name)) continue;
      if (d.type === 'cycle') continue;
      const json = path.join(tmp, `${name}.json`);
      fs.writeFileSync(json, JSON.stringify(toArchify(d, name), null, 2));
      execFileSync(process.execPath, [cli, 'export-svg', d.type, json, path.join(tmp, name), '--theme', 'both'], { stdio: ['ignore', 'ignore', 'inherit'] });
      for (const theme of ['light', 'dark']) {
        const svg = fs.readFileSync(path.join(tmp, `${name}-${theme}.svg`), 'utf8');
        fs.writeFileSync(path.join(outDir, `${name}-${theme}.svg`), clean(svg));
      }
      console.log(`built ${name}`);
    }
    // Cycles take their colors and font from an Archify-built diagram, so they are drawn last.
    const reference = sources.find(s => s.d.type !== 'cycle').name;
    for (const { name, d } of sources) {
      if (d.type !== 'cycle' || (only.length && !only.includes(name))) continue;
      for (const theme of ['light', 'dark']) {
        const archifySvg = fs.readFileSync(path.join(outDir, `${reference}-${theme}.svg`), 'utf8');
        fs.writeFileSync(path.join(outDir, `${name}-${theme}.svg`), cycleSvg(d, archifySvg));
      }
      console.log(`drew ${name} (circle, by script)`);
    }
    for (const [from, to] of [['archify/LICENSE', 'ARCHIFY-LICENSE'], ['archify/NOTICE', 'ARCHIFY-NOTICE'], ['archify/assets/JetBrainsMono-OFL.txt', 'JetBrainsMono-OFL.txt']]) {
      fs.copyFileSync(path.join(archifyDir, from), path.join(outDir, to));
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
