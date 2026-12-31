// 10問の定義。数式を変えたら `npm run formulas` でSVGを作り直す。
// 大小の正しさは tests/questions.test.ts で数値計算により確かめている。

export type Choice = 'a' | 'b';

export interface Question {
  /** 数式（TeX） */
  a: string;
  b: string;
  /** 大きい方 */
  answer: Choice;
  /** ゲートに着くまでの秒数 */
  seconds: number;
  /** 結果画面で見せる値（TeX） */
  valueA: string;
  valueB: string;
  /** 値を1つに決めるための条件。問題中も表示する */
  note?: string;
  explain: string;
}

export const QUESTIONS: readonly Question[] = [
  { a: '7+8', b: '6+10', answer: 'b', seconds: 6, valueA: '7+8=15', valueB: '6+10=16', explain: '15より16が大きい。' },
  { a: '7\\times 8', b: '6\\times 9', answer: 'a', seconds: 6, valueA: '7\\times 8=56', valueB: '6\\times 9=54', explain: '56と54。差はたった2です。' },
  { a: '\\frac{3}{4}', b: '\\frac{5}{7}', answer: 'a', seconds: 8, valueA: '\\frac{3}{4}=0.75', valueB: '\\frac{5}{7}\\approx 0.714', explain: '分母を28にそろえると、21/28と20/28です。' },
  { a: '\\sqrt{10}', b: '3.1', answer: 'a', seconds: 8, valueA: '\\sqrt{10}\\approx 3.162', valueB: '3.1', explain: '3.1を2乗すると9.61で、10に届きません。' },
  { a: '2^{10}', b: '10^{3}', answer: 'a', seconds: 8, valueA: '2^{10}=1024', valueB: '10^{3}=1000', explain: '2を10回かけると1024。1000を少しだけ超えます。' },
  { a: '\\log_2 3', b: '\\log_3 5', answer: 'a', seconds: 12, valueA: '\\log_2 3\\approx 1.585', valueB: '\\log_3 5\\approx 1.465', explain: '3/2と比べます。2³＜3² なので log₂3 は1.5より大きく、5²＜3³ なので log₃5 は1.5より小さい。' },
  { a: '\\sin 1', b: '\\sin 60^\\circ', answer: 'b', seconds: 12, valueA: '\\sin 1\\approx 0.841', valueB: '\\sin 60^\\circ\\approx 0.866', note: 'sin 1 の1はラジアン', explain: '1ラジアンは約57.3°。60°より少し小さい角です。' },
  { a: 'e^{\\pi}', b: '\\pi^{e}', answer: 'a', seconds: 15, valueA: 'e^{\\pi}\\approx 23.14', valueB: '\\pi^{e}\\approx 22.46', explain: '(log x)/x は x＝e で最大になります。そこから e^π の方が大きいとわかります。' },
  { a: '\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx', b: '\\int_{-\\infty}^{\\infty}\\frac{1}{\\sqrt{2\\pi}}\\,e^{-x^2/2}\\,dx', answer: 'a', seconds: 15, valueA: '\\sqrt{\\pi}\\approx 1.772', valueB: '1', explain: 'ガウス積分は√π。もう一方は標準正規分布の密度関数の積分で、確率の合計なのでちょうど1です。' },
  { a: 'i^{\\,i}', b: '\\frac{1}{5}', answer: 'a', seconds: 15, valueA: 'i^{\\,i}=e^{-\\pi/2}\\approx 0.208', valueB: '\\frac{1}{5}=0.2', note: '虚数の累乗は主値で比べる', explain: '虚数の虚数乗なのに、値は実数になります。' },
];
