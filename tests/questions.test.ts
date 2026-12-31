import { describe, expect, it } from 'vitest';
import { FORMULAS } from '../src/formulas.ts';
import { QUESTIONS } from '../src/questions.ts';

const { PI, E, sqrt, log2, log, sin, exp } = Math;
const gauss = () => {
  let s = 0;
  for (let x = -10; x < 10; x += 1e-3) s += exp(-x * x) * 1e-3;
  return s;
};
const normal = () => {
  let s = 0;
  for (let x = -12; x < 12; x += 1e-3) s += (exp((-x * x) / 2) / sqrt(2 * PI)) * 1e-3;
  return s;
};
// 問題データとは別に、式の値を計算し直した表
const VALUES: [string, number, string, number][] = [
  ['7+8', 7 + 8, '6+10', 6 + 10],
  ['7\\times 8', 7 * 8, '6\\times 9', 6 * 9],
  ['\\frac{3}{4}', 3 / 4, '\\frac{5}{7}', 5 / 7],
  ['\\sqrt{10}', sqrt(10), '3.1', 3.1],
  ['2^{10}', 2 ** 10, '10^{3}', 10 ** 3],
  ['\\log_2 3', log2(3), '\\log_3 5', log(5) / log(3)],
  ['\\sin 1', sin(1), '\\sin 60^\\circ', sin(PI / 3)],
  ['e^{\\pi}', E ** PI, '\\pi^{e}', PI ** E],
  ['\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx', gauss(), '\\int_{-\\infty}^{\\infty}\\frac{1}{\\sqrt{2\\pi}}\\,e^{-x^2/2}\\,dx', normal()],
  ['i^{\\,i}', exp(-PI / 2), '\\frac{1}{5}', 1 / 5],
];

describe('問題', () => {
  it('10問ある', () => expect(QUESTIONS).toHaveLength(10));

  it.each(VALUES.map((v, i) => [i + 1, v] as const))('%i問目の正解が数値計算と一致する', (n, [ta, va, tb, vb]) => {
    const q = QUESTIONS[n - 1]!;
    expect([q.a, q.b]).toEqual([ta, tb]);
    expect(Math.abs(va - vb)).toBeGreaterThan(1e-3);
    expect(q.answer).toBe(va > vb ? 'a' : 'b');
    // 結果画面に出す値も正しいか
    for (const [tex, v] of [[q.valueA, va], [q.valueB, vb]] as const) {
      const shown = tex.match(/(?:=|\\approx )([\d.]+)$/)?.[1] ?? (/^[\d.]+$/.test(tex) ? tex : null);
      expect(shown, tex).not.toBeNull();
      expect(v.toFixed(shown!.split('.')[1]?.length ?? 0)).toBe(Number(shown).toFixed(shown!.split('.')[1]?.length ?? 0));
    }
  });

  it('すべての数式のSVGがある', () => {
    for (const q of QUESTIONS) for (const t of [q.a, q.b, q.valueA, q.valueB]) expect(FORMULAS[t], t).toContain('<svg');
  });
});
