import { defineConfig } from 'vitest/config';

export default defineConfig({
  // どの場所に置いても動くよう、相対パスで読み込む
  base: './',
  // Three.js を含むため、1ファイルが500kBを超えるのは想定どおり
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'] },
});
