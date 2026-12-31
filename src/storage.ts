// 自己ベストと音の設定を、このブラウザにだけ保存する
export interface Best {
  correct: number;
  /** 全問正解したときの最短タイム（秒） */
  time: number | null;
}
const KEY = 'nitaku-road:best';
const MUTE = 'nitaku-road:mute';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 保存できない環境でも遊べるようにする */
  }
};

export function parseBest(raw: string | null): Best {
  try {
    const v = JSON.parse(raw ?? '') as Partial<Best> | null;
    const correct = Number.isInteger(v?.correct) && v!.correct! >= 0 ? v!.correct! : 0;
    const time = typeof v?.time === 'number' && v.time > 0 ? v.time : null;
    return { correct, time };
  } catch {
    return { correct: 0, time: null };
  }
}

export function mergeBest(best: Best, correct: number, clearTime: number | null): Best {
  return {
    correct: Math.max(best.correct, correct),
    time: clearTime === null ? best.time : Math.min(best.time ?? Infinity, clearTime),
  };
}

export const loadBest = (): Best => parseBest(read(KEY));
export const saveBest = (b: Best): void => write(KEY, JSON.stringify(b));
export const loadMute = (): boolean => read(MUTE) === '1';
export const saveMute = (m: boolean): void => write(MUTE, m ? '1' : '0');
