// 共有カードの画像を、ゲームの3D画面から作って public/ogp/ に書き出す（Chromeが必要）
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { createServer } from 'vite';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out = new URL('../public/ogp/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
let finish;
const done = new Promise((r) => (finish = r));
let count = 0;
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 5199, strictPort: true, hmr: false },
  plugins: [{
    name: 'save-ogp',
    configureServer(s) {
      s.middlewares.use((req, res, next) => {
        if (req.method !== 'POST') return next();
        const parts = [];
        req.on('data', (d) => parts.push(d)).on('end', () => {
          const body = Buffer.concat(parts);
          if (req.url === '/done') finish(body.toString());
          else { writeFileSync(join(out, basename(req.url)), body); count++; }
          res.end();
        });
      });
    },
  }],
});
await server.listen();
const browser = spawn(chrome, ['--headless=new', '--no-first-run', '--force-device-scale-factor=2', '--window-size=1300,800', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'ogp-'))}`, 'http://127.0.0.1:5199/scripts/ogp.html'], { stdio: 'ignore' });
const result = await Promise.race([done, new Promise((r) => setTimeout(() => r('時間切れ'), 90000))]);
browser.kill();
await server.close();
console.log(`画像 ${count} 枚: ${result}`);
process.exit(result === 'ok' ? 0 : 1);
