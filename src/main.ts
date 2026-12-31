// 起動、入力、画面の切り替え
import './style.css';
import { Sound } from './audio.ts';
import { FORMULAS } from './formulas.ts';
import { Game, type GameEvent } from './game.ts';
import { shareUrl, type Rank } from './rank.ts';
import { loadBest, loadMute, mergeBest, saveBest, saveMute } from './storage.ts';
import { World } from './world.ts';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const svg = (tex: string) => FORMULAS[tex] ?? '';
const clock = (s: number) => {
  const tenth = Math.round(s * 10);
  const m = Math.floor(tenth / 600);
  const rest = ((tenth % 600) / 10).toFixed(1);
  return m ? `${m}分${rest}秒` : `${rest}秒`;
};

const game = new Game();
const sound = new Sound();
let best = loadBest();
let world: World;
let shown = -1;

const show = (id: string, on: boolean) => {
  $(id).hidden = !on;
};

function refresh(): void {
  const { phase, paused } = game;
  const playing = phase === 'run' || phase === 'passed' || phase === 'wrong';
  show('title', phase === 'title');
  show('hud', playing && !paused);
  $('card').hidden = $('note').hidden = phase !== 'run';
  show('good', phase === 'passed' && !paused);
  show('keys', phase === 'run' && !paused && game.index < 2);
  show('dash', phase === 'run' && !paused);
  show('res', phase === 'over' || phase === 'clear');
  show('paused', paused);
  show('pause', (phase === 'run' || phase === 'passed') && !paused);
}

function showQuestion(): void {
  const q = game.question;
  const left = q[game.left];
  const right = q[game.right];
  for (const [id, tex] of [['fa', left], ['fb', right]] as const) {
    $(id).innerHTML = svg(tex);
    // 分数や積分など背の高い式ほど大きく見せる
    const el = $(id).querySelector('svg');
    el?.style.setProperty('--h', `${Math.round(34 + Number(el.getAttribute('height')) * 0.22)}px`);
  }
  $('note').textContent = `${game.index + 1} / ${game.questions.length}問目` + (q.note ? `・${q.note}` : '');
  world.setQuestion(left, right);
}

function showEggs(): void {
  const total = game.questions.length;
  $('eggs').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < game.correct ? 'd' : i === game.index ? 'n' : ''}"></i>`).join('');
  $('eggs').setAttribute('aria-label', `${total}問中${game.correct}問正解`);
}

function showTitle(): void {
  const el = $('tbest');
  el.hidden = best.correct === 0;
  el.textContent = best.time !== null ? `自己ベスト 全問正解・${clock(best.time)}` : `自己ベスト ${best.correct}問正解`;
}

/** 結果を匿名で送り、上位何%かを受け取る。送れなくても遊びには影響しない */
async function showRank(): Promise<void> {
  const correct = game.correct;
  const tenths = game.phase === 'clear' ? Math.round(game.elapsed * 10) : 0;
  const rank = $('rank');
  const share = $<HTMLAnchorElement>('share');
  share.href = shareUrl(location.origin, correct, null);
  try {
    const res = await fetch('/api/result', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ correct, tenths }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const { top, plays } = (await res.json()) as Rank;
    if (top === null) {
      rank.textContent = '挑戦がもう少し集まると、上位何%かが出ます。';
    } else {
      rank.innerHTML = `<b class="dela">上位${top}%</b><span>これまでの${plays.toLocaleString('ja-JP')}回の挑戦の中で</span>`;
      share.href = shareUrl(location.origin, correct, top);
    }
  } catch {
    rank.hidden = true;
  }
}

const RESULT_BUTTONS = (label: string) => `<div class="row"><button id="again" class="go dela">${label}</button><a id="share" class="share" target="_blank" rel="noopener">Xでシェア</a></div>`;
const RANK = '<p id="rank">順位を調べています…</p>';

function showOver(): void {
  const q = game.question;
  const answerLeft = game.answerLane === -1;
  const row = (side: 'a' | 'b', lane: number) => {
    const tag = [q.answer === side ? '大きい' : '', game.chosen === lane ? '選んだ方' : ''].filter(Boolean).join('・');
    return `<div style="background:var(--${lane === -1 ? 'a' : 'b'})">${svg(side === 'a' ? q.valueA : q.valueB)}<span>${tag}</span></div>`;
  };
  const lead = game.chosen === 0 ? 'どちらのゲートも選んでいませんでした。' : '';
  $('box').innerHTML = `<h2 class="dela">${game.index + 1}問目で転落</h2>${RANK}
    <p>${lead}正解は${answerLeft ? '左の赤い' : '右の青い'}ゲートでした。</p>
    <div class="cmp">${row(game.left, -1)}${row(game.right, 1)}</div>
    <p>${q.explain}</p><p class="muted">自己ベスト ${best.correct}問正解</p>
    ${RESULT_BUTTONS('もう一度')}`;
  void showRank();
}

function showClear(record: boolean): void {
  $('box').innerHTML = `<h2 class="dela">${game.questions.length}問クリア！</h2>${RANK}
    <p>虚数の虚数乗まで、すべて正解しました。</p>
    <p class="stat">タイム ${clock(game.elapsed)}<br>${record ? '自己ベスト更新！' : `自己ベスト ${clock(best.time ?? game.elapsed)}`}</p>
    ${RESULT_BUTTONS('もう一度走る')}`;
  void showRank();
}

function start(): void {
  sound.unlock();
  game.start();
  shown = -1;
  (document.activeElement as HTMLElement | null)?.blur();
}

function handle(e: GameEvent): void {
  switch (e) {
    case 'start':
      sound.start();
      break;
    case 'move':
      sound.move();
      break;
    case 'tick':
      sound.tick();
      break;
    case 'pass': {
      sound.pass(game.index);
      const q = game.question;
      $('goodf').innerHTML = svg(q.answer === 'a' ? q.valueA : q.valueB);
      showEggs();
      break;
    }
    case 'wrong':
      sound.wrong();
      break;
    case 'collapse':
      sound.collapse();
      break;
    case 'over':
      best = mergeBest(best, game.correct, null);
      saveBest(best);
      showOver();
      refresh();
      $('again').focus({ preventScroll: true });
      break;
    case 'clear': {
      sound.clear();
      const record = best.time === null || game.elapsed < best.time;
      best = mergeBest(best, game.correct, game.elapsed);
      saveBest(best);
      showClear(record);
      refresh();
      $('again').focus({ preventScroll: true });
      break;
    }
  }
}

let view = '';
let steps = 0;
function tick(t: number, dt: number): void {
  game.update(dt);
  for (const e of game.takeEvents()) handle(e);
  if (game.phase === 'run' && shown !== game.index) {
    shown = game.index;
    showQuestion();
    showEggs();
  }
  const now = `${game.phase}${game.paused}${game.index}`;
  if (now !== view) {
    view = now;
    refresh();
  }
  if (game.phase === 'run') {
    const s = Math.ceil(game.remaining);
    const text = `${s}秒`;
    if ($('sec').textContent !== text) $('sec').textContent = text;
    $('sec').classList.toggle('hot', s <= 3);
    $('fa').classList.toggle('on', game.lane === -1);
    $('fb').classList.toggle('on', game.lane === 1);
    const n = Math.floor(game.distance / 2.5);
    if (n !== steps && !game.paused) sound.step();
    steps = n;
  }
  world.draw(game, t, dt);
}

function bindInput(): void {
  const stage = $('game');
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onButton = e.target instanceof HTMLButtonElement;
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        game.move(-1);
        break;
      case 'ArrowRight':
      case 'KeyD':
        game.move(1);
        break;
      case 'ArrowUp':
      case 'KeyW':
        if (game.phase === 'run' && !game.paused) game.dash = true;
        break;
      case 'Escape':
      case 'KeyP':
        if (!e.repeat) game.togglePause();
        break;
      case 'KeyM':
        if (!e.repeat) toggleMute();
        break;
      case 'Space':
      case 'Enter':
        // ボタンにフォーカスがあるときは、ボタン自身のクリックに任せる
        if (onButton || e.repeat) return;
        if (game.paused) game.togglePause(false);
        else if (game.phase === 'title' || game.phase === 'over' || game.phase === 'clear') start();
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') game.dash = false;
  });
  stage.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button,.box')) return;
    const r = stage.getBoundingClientRect();
    game.move(e.clientX < r.left + r.width / 2 ? -1 : 1);
  });
  const dash = $('dash');
  dash.addEventListener('pointerdown', () => {
    if (game.phase === 'run') game.dash = true;
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) dash.addEventListener(type, () => (game.dash = false));
  $('play').addEventListener('click', start);
  $('box').addEventListener('click', (e) => {
    if ((e.target as Element).closest('#again')) start();
  });
  $('pause').addEventListener('click', () => {
    game.togglePause(true);
    $('pause').blur();
  });
  $('resume').addEventListener('click', () => {
    game.togglePause(false);
    $('resume').blur();
  });
  $('mute').addEventListener('click', () => {
    toggleMute();
    $('mute').blur();
  });
  // 別の画面に切り替えたら自動で止める
  addEventListener('blur', () => game.togglePause(true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.togglePause(true);
  });
}

function toggleMute(on = !sound.muted): void {
  sound.setMuted(on);
  saveMute(on);
  $('mute').setAttribute('aria-pressed', String(on));
  document.getElementById('wave')!.setAttribute('d', on ? 'M16 9.5l5 5M21 9.5l-5 5' : 'M17 8.5a5 5 0 0 1 0 7');
}

async function boot(): Promise<void> {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    world = new World($<HTMLCanvasElement>('c'), $('game'), calm);
  } catch (e) {
    console.error(e);
    show('fatal', true);
    return;
  }
  await world.load();
  toggleMute(loadMute());
  showTitle();
  bindInput();

  if (import.meta.env.MODE === 'e2e') {
    // 自動テスト用。時間を手で進める（通常のビルドには含まれない）
    let t = 0;
    Object.assign(window, { nitaku: { game, tick: (dt: number) => tick((t += dt), dt) } });
    tick(0, 0);
    return;
  }

  let last = performance.now();
  let frames = 0;
  let since = last;
  let slow = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(now / 1000, dt);
    frames++;
    if (now - since > 1000) {
      const fps = (frames * 1000) / (now - since);
      slow = now - since < 2000 && fps < 48 ? slow + 1 : 0;
      if (slow >= 2) {
        world.lowerQuality();
        slow = 0;
      }
      frames = 0;
      since = now;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
