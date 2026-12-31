// questions.ts の数式をSVGに変換し、src/formulas.ts に書き出す
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { QUESTIONS } from '../src/questions.ts';

const require = createRequire(import.meta.url);
const { mathjax } = require('mathjax-full/js/mathjax.js');
const { TeX } = require('mathjax-full/js/input/tex.js');
const { SVG } = require('mathjax-full/js/output/svg.js');
const { liteAdaptor } = require('mathjax-full/js/adaptors/liteAdaptor.js');
const { RegisterHTMLHandler } = require('mathjax-full/js/handlers/html.js');

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', { InputJax: new TeX(), OutputJax: new SVG({ fontCache: 'none' }) });

const toSvg = (tex) => {
  const svg = adaptor.innerHTML(doc.convert(tex, { display: true }));
  if (svg.includes('data-mjx-error')) throw new Error(`数式を変換できません: ${tex}`);
  const viewBox = svg.match(/viewBox="([^"]+)"/)[1];
  const [, , w, h] = viewBox.split(' ').map(Number);
  return svg
    .replace(/<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${Math.round(w / 10)}" height="${Math.round(h / 10)}" fill="currentColor" stroke="currentColor" stroke-width="0" aria-hidden="true">`)
    .replace(/ data-[\w-]+="[^"]*"/g, '');
};

const out = {};
for (const q of QUESTIONS) for (const tex of [q.a, q.b, q.valueA, q.valueB]) out[tex] ??= toSvg(tex);
writeFileSync(
  new URL('../src/formulas.ts', import.meta.url),
  `// 自動生成: npm run formulas（直接編集しない）\nexport const FORMULAS: Readonly<Record<string, string>> = ${JSON.stringify(out, null, 1)};\n`,
);
console.log(`数式 ${Object.keys(out).length} 個を書き出しました`);
