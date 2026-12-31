// 順位の計算と共有リンク。ブラウザとWorkerの両方で使う。
export const TOTAL = 10;
/** これより挑戦が少ないうちは順位を出さない */
export const MIN_PLAYS = 30;
/** カードの画像を用意している区切り（上位◯%以内） */
export const TIERS = [1, 3, 5, 10, 20, 30, 50] as const;

// 全問正解にかかる時間の範囲。ずっとダッシュしても約50秒、使わなければ約120秒
const FASTEST = 495;
const SLOWEST = 1215;

export interface Result {
  correct: number;
  tenths: number;
}
export interface Rank {
  /** 上位何%か。挑戦が少ないうちは null */
  top: number | null;
  plays: number;
}

/** 送られてきた値を確かめる。ありえない結果なら null */
export function parseResult(v: unknown): Result | null {
  if (typeof v !== 'object' || v === null) return null;
  const { correct, tenths } = v as Record<string, unknown>;
  if (!Number.isInteger(correct) || !Number.isInteger(tenths)) return null;
  const c = correct as number;
  const t = tenths as number;
  if (c < 0 || c > TOTAL) return null;
  if (c === TOTAL ? t < FASTEST || t > SLOWEST : t !== 0) return null;
  return { correct: c, tenths: t };
}

/** better: 自分より良い結果の数、plays: 自分を含む全体の数 */
export function toRank(better: number, plays: number): Rank {
  if (plays < MIN_PLAYS) return { top: null, plays };
  return { top: Math.min(100, Math.max(1, Math.ceil(((better + 1) / plays) * 100))), plays };
}

export const tierOf = (top: number | null): number | null => (top === null ? null : (TIERS.find((t) => top <= t) ?? null));

export function sharePath(correct: number, top: number | null): string {
  const tier = tierOf(top);
  return `/r/${correct}${tier === null ? '' : `-${tier}`}`;
}

export function parseSharePath(path: string): { correct: number; tier: number | null } | null {
  const m = path.match(/^\/r\/(\d{1,2})(?:-(\d{1,2}))?$/);
  if (!m) return null;
  const correct = Number(m[1]);
  const tier = m[2] === undefined ? null : Number(m[2]);
  if (correct > TOTAL || String(correct) !== m[1]) return null;
  if (tier !== null && !(TIERS as readonly number[]).includes(tier)) return null;
  return { correct, tier };
}

export const scoreText = (correct: number) => (correct === TOTAL ? '全問正解' : `${correct}問正解`);

export function shareUrl(origin: string, correct: number, top: number | null): string {
  const text = `二択ロードで${scoreText(correct)}！${top === null ? '' : `上位${top}%でした。`}\n#二択ロード`;
  return `https://x.com/intent/post?${new URLSearchParams({ text, url: origin + sharePath(correct, top) })}`;
}
