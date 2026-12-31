// 結果の集計と、共有リンクのカード情報。それ以外は静的ファイルをそのまま返す。
import { parseResult, parseSharePath, scoreText, toRank } from '../src/rank.ts';

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  LIMIT: RateLimit;
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

async function postResult(req: Request, env: Env, url: URL): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  // ほかのサイトのページからは受け付けない
  if (req.headers.get('origin') !== url.origin) return json({ error: 'origin' }, 403);
  // IPアドレスは回数制限にだけ使い、保存しない
  const { success } = await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') ?? 'unknown' });
  if (!success) return json({ error: 'busy' }, 429);
  if (Number(req.headers.get('content-length') ?? 0) > 200) return json({ error: 'size' }, 413);
  const r = parseResult(await req.json().catch(() => null));
  if (!r) return json({ error: 'result' }, 400);

  const [, rows] = await env.DB.batch<{ plays: number; better: number }>([
    env.DB.prepare('INSERT INTO tally (correct, tenths, plays) VALUES (?1, ?2, 1) ON CONFLICT (correct, tenths) DO UPDATE SET plays = plays + 1').bind(r.correct, r.tenths),
    env.DB.prepare('SELECT SUM(plays) AS plays, SUM(CASE WHEN correct > ?1 OR (correct = ?1 AND tenths < ?2) THEN plays ELSE 0 END) AS better FROM tally').bind(r.correct, r.tenths),
  ]);
  const row = rows!.results[0]!;
  return json(toRank(row.better, row.plays));
}

async function page(req: Request, env: Env, url: URL): Promise<Response> {
  const share = parseSharePath(url.pathname);
  if (!share && url.pathname !== '/') return Response.redirect(url.origin + '/', 302);
  const html = await env.ASSETS.fetch(new Request(url.origin + '/', { method: req.method === 'HEAD' ? 'HEAD' : 'GET' }));

  const title = share ? `${scoreText(share.correct)}${share.tier === null ? '' : `・上位${share.tier}%以内`}｜二択ロード` : '二択ロード';
  const image = share ? `${share.correct}${share.tier === null ? '' : `-${share.tier}`}` : 'default';
  const description = '数式の大きい方のゲートへ走れ。足し算から虚数の虚数乗まで、全10問。';
  const tags = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', '二択ロード'],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', url.origin + url.pathname],
    ['property', 'og:image', `${url.origin}/ogp/${image}.jpg`],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', title],
    ['name', 'twitter:card', 'summary_large_image'],
  ].map(([k, n, v]) => `<meta ${k}="${n}" content="${v}">`);
  const out = new HTMLRewriter()
    .on('head', {
      element(e) {
        // /r/… でも、ゲームのファイルをサイトの先頭から読み込む
        e.prepend('<base href="/">', { html: true });
        e.append(tags.join(''), { html: true });
      },
    })
    .transform(html);
  const headers = new Headers(out.headers);
  headers.delete('etag');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(out.body, { status: out.status, headers });
}

export default {
  async fetch(req, env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/result') return postResult(req, env, url);
    if (url.pathname === '/' || url.pathname.startsWith('/r/')) return page(req, env, url);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
