import { describe, expect, it } from 'vitest';
import { Game } from '../src/game.ts';
import { MIN_PLAYS, parseResult, parseSharePath, sharePath, shareUrl, tierOf, toRank } from '../src/rank.ts';

describe('順位', () => {
  it('上位何%かを計算する', () => {
    expect(toRank(0, 1000).top).toBe(1);
    expect(toRank(99, 1000).top).toBe(10);
    expect(toRank(100, 1000).top).toBe(11);
    expect(toRank(999, 1000).top).toBe(100);
  });
  it('挑戦が少ないうちは出さない', () => {
    expect(toRank(0, MIN_PLAYS - 1).top).toBeNull();
    expect(toRank(0, MIN_PLAYS).top).toBe(10);
  });
  it('ありえない結果は受け付けない', () => {
    for (const v of [null, 1, {}, { correct: 11, tenths: 0 }, { correct: -1, tenths: 0 }, { correct: 3, tenths: 5 }, { correct: 10, tenths: 0 }, { correct: 10, tenths: 300 }, { correct: 2.5, tenths: 0 }, { correct: '3', tenths: 0 }]) expect(parseResult(v), JSON.stringify(v)).toBeNull();
    expect(parseResult({ correct: 3, tenths: 0 })).toEqual({ correct: 3, tenths: 0 });
  });
  it.each([true, false])('実際に出せるタイムは受け付ける（ダッシュ %s）', (dash) => {
    for (const fps of [20, 60, 144]) {
      const g = new Game();
      g.start();
      while (g.phase !== 'clear') {
        g.dash = dash;
        g.move(g.answerLane);
        g.update(1 / fps);
      }
      expect(parseResult({ correct: 10, tenths: Math.round(g.elapsed * 10) }), `${g.elapsed}`).not.toBeNull();
    }
  });
});

describe('共有リンク', () => {
  it('区切りにまとめる', () => expect([1, 2, 7, 50, 51, null].map(tierOf)).toEqual([1, 3, 10, 50, null, null]));
  it('作ったリンクを読み戻せる', () => {
    expect(parseSharePath(sharePath(9, 12))).toEqual({ correct: 9, tier: 20 });
    expect(parseSharePath(sharePath(0, null))).toEqual({ correct: 0, tier: null });
  });
  it('決まった形以外は読まない', () => {
    for (const p of ['/r/11', '/r/09', '/r/3-7', '/r/3-', '/r/<b>', '/r/3/x', '/x']) expect(parseSharePath(p), p).toBeNull();
  });
  it('Xの投稿画面を開く', () => {
    const u = new URL(shareUrl('https://example.com', 9, 12));
    expect(u.origin + u.pathname).toBe('https://x.com/intent/post');
    expect(u.searchParams.get('text')).toContain('9問正解！上位12%');
    expect(u.searchParams.get('url')).toBe('https://example.com/r/9-20');
  });
});
