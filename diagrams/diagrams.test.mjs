// node --test diagrams/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from './build.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const pages = ['README.md', ...fs.readdirSync(path.join(root, 'docs')).map(f => `docs/${f}`)];
const sources = fs.readdirSync(path.join(root, 'diagrams/src')).map(f => [path.basename(f, '.txt'), parse(read(`diagrams/src/${f}`))]);

test('every diagram used in the docs has a light and a dark SVG', () => {
  const used = new Set(pages.flatMap(p => [...read(p).matchAll(/diagrams\/svg\/([\w-]+)-(?:light|dark)\.svg/g)].map(m => m[1])));
  assert.ok(used.size > 0);
  for (const name of used) {
    for (const theme of ['light', 'dark']) assert.ok(fs.existsSync(path.join(root, `diagrams/svg/${name}-${theme}.svg`)), `${name}-${theme}.svg is missing`);
  }
  for (const [name] of sources) assert.ok(used.has(name), `diagrams/src/${name}.txt is not used in any page`);
});

test('every section is in the mind map and linked from the README', () => {
  const map = Object.fromEntries(sources)['mindmap'];
  const readme = read('README.md');
  for (const f of fs.readdirSync(path.join(root, 'docs'))) {
    assert.ok(Object.values(map.docs).includes(`docs/${f}`), `docs/${f} is not in the mind map`);
    assert.ok(readme.includes(`](docs/${f})`), `docs/${f} is not linked from the README`);
  }
});

test('every circle diagram closes: the last arrow reaches the first step', () => {
  for (const [name, d] of sources.filter(([, d]) => d.type === 'cycle')) {
    for (const theme of ['light', 'dark']) {
      const svg = read(`diagrams/svg/${name}-${theme}.svg`);
      const boxes = Object.fromEntries([...svg.matchAll(/data-node="([^"]+)" data-box="([^"]+)"/g)].map(m => [m[1], m[2].split(' ').map(Number)]));
      const arcs = [...svg.matchAll(/data-from="([^"]+)" data-to="([^"]+)" d="M[^A]+A[\d.]+ [\d.]+ 0 0 1 ([\d.]+) ([\d.]+)"/g)];
      assert.deepEqual(Object.keys(boxes), d.main);
      assert.equal(arcs.length, d.main.length, `${name}: one arrow per step`);
      d.main.forEach((id, k) => {
        const next = d.main[(k + 1) % d.main.length];
        const arc = arcs.find(a => a[1] === id);
        assert.equal(arc?.[2], next, `${name}: ${id} must lead to ${next}`);
        const [x, y] = [+arc[3], +arc[4]], [bx, by, w, h] = boxes[next];
        const gap = Math.max(bx - x, x - (bx + w), by - y, y - (by + h), 0);
        assert.ok(gap < 12, `${name} (${theme}): the arrow into ${next} stops ${gap.toFixed(1)}px short`);
      });
    }
  }
});
