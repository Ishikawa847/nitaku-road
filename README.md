# 二択ロード

**大きい方のゲートへ走れ。間違えたら、橋が落ちる。**

鶏が橋を走りながら、「どちらが大きい？」の二択を選んで進むブラウザ3Dゲームです。
足し算から始まり、最後はガウス積分と虚数の虚数乗。全10問、1問でも間違えると1問目からやり直しです。

![数式の書かれた赤と青のゲートへ走る鶏](docs/images/play.jpg)

## 遊び方

ゲートに着くまでに、値が大きいと思う側へ移動します。着く直前まで選び直せますが、中央にいたままでも転落します。

| 操作 | 動き |
|---|---|
| `←` `→` / `A` `D` / 画面の左右をクリック | 移動 |
| `↑` / `W` を押し続ける | ダッシュ（3倍の速さ。クリアタイムが縮む） |
| `Space` / `Enter` | 開始・やり直し |
| `Esc` / `P` | 一時停止 |
| `M` | 消音 |

PCのブラウザ向けです。自己ベストは、遊んだブラウザの中にだけ保存されます。

結果画面には「上位何%か」が出て、結果をXで共有できます。サーバーに残すのは、正解数とタイムごとの挑戦回数だけです。個人を特定する情報は保存しません。

## 開発

Node.js 24 で動作を確認しています。

```sh
npm install --ignore-scripts
npm run dev
```

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発用サーバーを起動 |
| `npm test` | 問題の正誤とゲーム進行のテスト |
| `npm run build` | 数式の変換、型チェック、`dist/` への書き出し |
| `npm run preview` | 順位や共有ページも含め、公開時と同じ形で手元で動かす |
| `npm run ogp` | 共有カードの画像を作り直す（Chromeが必要） |
| `npm run formulas` | 数式をSVGに変換し直す |

### 構成

ゲームは Three.js、TypeScript、Vite で作った静的サイトです。順位の集計と共有ページだけ、Cloudflare Workers と D1（データベース）を使います。`npm run dev` では順位は表示されません。

```
src/
├─ main.ts        起動、入力、画面の切り替え
├─ game.ts        進行と正誤判定（画面に依存しない）
├─ questions.ts   10問の数式・答え・制限時間・解説
├─ formulas.ts    数式のSVG（自動生成。直接編集しない）
├─ world.ts       橋・海・ゲート・カメラ
├─ chicken.ts     鶏
├─ audio.ts       効果音（その場で合成）
├─ rank.ts        順位の計算と共有リンク
└─ storage.ts     自己ベストの保存
worker/index.ts   結果の集計APIと共有ページ
migrations/       データベースの定義
public/ogp/       共有カードの画像（自動生成）
```

### 問題を変えるには

1. `src/questions.ts` の数式（TeX）、答え、解説を書き換える
2. `tests/questions.test.ts` の表に、同じ数式とその値の計算を書く
3. `npm run formulas` と `npm test` を実行する

答えの大小は、問題データとは別に数値計算したものと照合しています。

## 公開

Cloudflare Workers と D1 を使います（設定は `wrangler.jsonc`）。

```sh
npx wrangler login
npx wrangler d1 create nitaku-road   # 初回だけ。表示されたIDを wrangler.jsonc の database_id に書く
npm run db:remote                    # 初回と、migrations/ を増やしたとき
npm run deploy   # テストとビルドのあとに公開する
```

## 資料

- [要件](docs/requirements.md) — 仕様と問題の一覧（**答えが載っています**）
- `mock/` — 採用した見た目のモック
- `mock-rich/` — 不採用にした、嵐の海などを描き込んだモック

## 利用しているソフトウェア

- [Three.js](https://threejs.org/)（MIT License）
- [MathJax](https://www.mathjax.org/)（Apache License 2.0）— 数式の変換
- [Dela Gothic One](https://fonts.google.com/specimen/Dela+Gothic+One)、[Zen Kaku Gothic New](https://fonts.google.com/specimen/Zen+Kaku+Gothic+New)（SIL Open Font License 1.1）— Google Fonts から読み込み
