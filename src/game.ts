// ゲームの進行と正誤判定。画面や3Dには触れないので、単体でテストできる。
import { QUESTIONS, type Choice, type Question } from './questions.ts';

export type Phase = 'title' | 'run' | 'passed' | 'wrong' | 'over' | 'clear';
export type Lane = -1 | 0 | 1;
export type GameEvent = 'start' | 'move' | 'tick' | 'pass' | 'wrong' | 'collapse' | 'over' | 'clear';

/** 1秒に進む距離 */
export const SPEED = 10;
export const DASH = 3;
export const LANE_X = 2.7;
/** これより中央寄りでゲートに着くと、柱にぶつかった扱い */
export const CENTER = 0.7;
/** 橋の1区切りの長さ。崩れる区画の真ん中で止まるために使う */
export const BAY = 12;
const PASS_SECONDS = 1.5;
const FALL_SECONDS = 1.8;

export class Game {
  phase: Phase = 'title';
  paused = false;
  index = 0;
  /** 左のゲートに出す式 */
  left: Choice = 'a';
  lane: Lane = 0;
  x = 0;
  dash = false;
  /** ゲートまでの残り秒数（ダッシュすると速く減る） */
  remaining = 0;
  /** 走っていた時間の合計 */
  elapsed = 0;
  /** 走った距離 */
  distance = 0;
  /** 次のゲートの位置（distance と同じ軸） */
  gateAt = 0;
  /** 橋が崩れてからの秒数。崩れていなければ -1 */
  fall = -1;
  correct = 0;
  private stopAt = 0;
  private wait = 0;
  private events: GameEvent[] = [];
  private readonly random: () => number;
  readonly questions: readonly Question[];

  constructor(random: () => number = Math.random, questions: readonly Question[] = QUESTIONS) {
    this.random = random;
    this.questions = questions;
  }

  get question(): Question {
    return this.questions[this.index]!;
  }
  get right(): Choice {
    return this.left === 'a' ? 'b' : 'a';
  }
  get answerLane(): Lane {
    return this.question.answer === this.left ? -1 : 1;
  }
  /** 選んだ側。中央なら 0 */
  get chosen(): Lane {
    return Math.abs(this.x) < CENTER ? 0 : this.x < 0 ? -1 : 1;
  }

  start(): void {
    this.phase = 'run';
    this.paused = false;
    this.index = 0;
    this.lane = 0;
    this.x = 0;
    this.dash = false;
    this.elapsed = 0;
    this.distance = 0;
    this.fall = -1;
    this.correct = 0;
    this.nextGate();
    this.events.push('start');
  }

  move(lane: Lane): void {
    if (this.paused || (this.phase !== 'run' && this.phase !== 'passed') || lane === this.lane) return;
    this.lane = lane;
    this.events.push('move');
  }

  togglePause(on = !this.paused): void {
    if (this.phase === 'run' || this.phase === 'passed') {
      this.paused = on;
      this.dash = false;
    }
  }

  /** たまった出来事を取り出す（効果音や画面の切り替えに使う） */
  takeEvents(): GameEvent[] {
    return this.events.splice(0);
  }

  update(dt: number): void {
    if (this.paused) return;
    const target = this.lane * LANE_X;
    switch (this.phase) {
      case 'run': {
        this.x += (target - this.x) * (1 - Math.exp(-dt * 11));
        const step = Math.min(dt * (this.dash ? DASH : 1), this.remaining);
        const before = Math.ceil(this.remaining);
        this.remaining -= step;
        this.distance += step * SPEED;
        this.elapsed += dt;
        const now = Math.ceil(this.remaining);
        if (now < before && now > 0 && now <= 3) this.events.push('tick');
        if (this.remaining <= 1e-9) this.arrive();
        break;
      }
      case 'passed':
        this.x += (target - this.x) * (1 - Math.exp(-dt * 11));
        this.distance += dt * SPEED;
        this.elapsed += dt;
        this.wait -= dt;
        if (this.wait <= 0) {
          if (this.index === this.questions.length - 1) {
            this.phase = 'clear';
            this.events.push('clear');
          } else {
            this.index++;
            this.phase = 'run';
            this.nextGate();
          }
        }
        break;
      case 'wrong':
        if (this.fall < 0) {
          this.distance = Math.min(this.stopAt, this.distance + dt * SPEED);
          if (this.distance >= this.stopAt) {
            this.fall = 0;
            this.events.push('collapse');
          }
        } else {
          this.fall += dt;
          if (this.fall >= FALL_SECONDS) {
            this.phase = 'over';
            this.events.push('over');
          }
        }
        break;
      case 'over':
        this.fall += dt;
        break;
    }
  }

  private nextGate(): void {
    this.left = this.random() < 0.5 ? 'a' : 'b';
    this.remaining = this.question.seconds;
    this.gateAt = this.distance + this.remaining * SPEED;
  }

  private arrive(): void {
    this.remaining = 0;
    this.dash = false;
    if (this.chosen === this.answerLane) {
      this.correct++;
      this.phase = 'passed';
      this.wait = PASS_SECONDS;
      this.events.push('pass');
    } else {
      this.phase = 'wrong';
      this.stopAt = Math.ceil((this.distance + 4) / BAY) * BAY;
      this.events.push('wrong');
    }
  }
}
