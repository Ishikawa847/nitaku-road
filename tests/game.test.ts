import { describe, expect, it } from 'vitest';
import { BAY, Game, type GameEvent, type Lane } from '../src/game.ts';
import { mergeBest, parseBest } from '../src/storage.ts';

const DT = 1 / 60;
const run = (g: Game, until: () => boolean, each?: () => void) => {
  const ev: GameEvent[] = [];
  for (let i = 0; i < 60 * 300 && !until(); i++) {
    each?.();
    g.update(DT);
    ev.push(...g.takeEvents());
  }
  expect(until()).toBe(true);
  return ev;
};
const flip = (l: Lane): Lane => (l === 0 ? 0 : l === 1 ? -1 : 1);

describe('進行', () => {
  it.each([['すべて左がa', (): number => 0], ['すべて左がb', (): number => 0.9], ['ランダム', Math.random]] as const)('正しい側を選び続けるとクリアする（%s）', (_, rnd) => {
    const g = new Game(rnd);
    g.start();
    const ev = run(g, () => g.phase === 'clear' || g.phase === 'over', () => g.move(g.answerLane));
    expect(g.phase).toBe('clear');
    expect(g.correct).toBe(10);
    expect(ev.filter((e) => e === 'pass')).toHaveLength(10);
  });

  it('左右を入れ替えると正解の側も入れ替わる', () => {
    const a = new Game(() => 0), b = new Game(() => 0.9);
    a.start();
    b.start();
    expect(a.answerLane).toBe(flip(b.answerLane));
  });

  it('間違えるとその問題で終わり、崩れる区画の真ん中で止まる', () => {
    const g = new Game();
    g.start();
    run(g, () => g.phase === 'over', () => g.move(g.index === 3 ? flip(g.answerLane) : g.answerLane));
    expect(g.index).toBe(3);
    expect(g.correct).toBe(3);
    expect(g.distance % BAY).toBeCloseTo(0);
  });

  it('中央のままゲートに着くとゲームオーバー', () => {
    const g = new Game();
    g.start();
    run(g, () => g.phase === 'over');
    expect(g.chosen).toBe(0);
    expect(g.correct).toBe(0);
  });

  it('着く直前まで選び直せる', () => {
    const g = new Game();
    g.start();
    run(g, () => g.phase !== 'run', () => g.move(g.remaining > 0.6 ? flip(g.answerLane) : g.answerLane));
    expect(g.phase).toBe('passed');
  });

  it('ダッシュすると早く着き、タイムが縮む', () => {
    const t = (dash: boolean) => {
      const g = new Game();
      g.start();
      run(g, () => g.phase === 'clear', () => {
        g.dash = dash;
        g.move(g.answerLane);
      });
      return g.elapsed;
    };
    expect(t(false)).toBeCloseTo(105 + 15, 0);
    expect(t(true)).toBeLessThan(55);
  });

  it('一時停止中は進まず、移動もできない', () => {
    const g = new Game();
    g.start();
    g.togglePause();
    g.move(1);
    g.update(3);
    expect(g.remaining).toBe(6);
    expect(g.lane).toBe(0);
  });

  it('やり直すと1問目に戻る', () => {
    const g = new Game();
    g.start();
    run(g, () => g.phase === 'over');
    g.start();
    expect([g.phase, g.index, g.correct, g.elapsed, g.fall, g.x]).toEqual(['run', 0, 0, 0, -1, 0]);
  });
});

describe('自己ベスト', () => {
  it('良い方だけを残す', () => {
    expect(mergeBest({ correct: 4, time: null }, 2, null)).toEqual({ correct: 4, time: null });
    expect(mergeBest({ correct: 10, time: 80 }, 10, 71.5)).toEqual({ correct: 10, time: 71.5 });
    expect(mergeBest({ correct: 10, time: 60 }, 10, 71.5)).toEqual({ correct: 10, time: 60 });
  });
  it('保存データが壊れていても落ちない', () => {
    for (const raw of [null, '', 'x', 'null', '{"correct":"9","time":-1}']) expect(parseBest(raw)).toEqual({ correct: 0, time: null });
  });
});
