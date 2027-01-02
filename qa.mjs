// Presses keys on each page with a real screen reader running and records what it said.
// Usage: node qa.mjs nvda|voiceover|none [fix ids, with commas]
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import scenarios from './scenarios.mjs';
const reader = process.argv[2] ?? 'none';
mkdirSync('out', { recursive: true });
const shell = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Test page</title><style>body{font:18px/1.5 system-ui}:focus{outline:3px solid #174acb}</style></head><body><main><h1>Test page</h1><button id="start" type="button">Start</button>\n${body}</main></body></html>`;
const server = createServer((req, res) => {
  const file = `snippets${req.url.split('?')[0]}.html`;
  if (!existsSync(file)) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(shell(readFileSync(file, 'utf8')));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const A = '@irs-public/aloud';
const T = 60000;
let browser, page, sr, press, type, listen, settle, context = () => undefined, stop = async () => {};
if (reader === 'voiceover') {
  const vo = await import(`${A}/web/voiceover`);
  const { safari } = await import(`${A}/src/web/safari.mjs`);
  browser = await safari.launch();
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 } });
  page = await ctx.newPage();
  sr = await vo.startVoiceOver();
  const focus = () => page.evaluate(() => ({ title: document.title, focused: Boolean(document.activeElement && document.activeElement !== document.body) }));
  press = (key) => vo.voiceOverCommand(sr, 'press', key, T, { focus });
  type = (text) => vo.voiceOverCommand(sr, 'type', text, T, { focus });
  listen = (key, ms) => vo.voiceOverListen(sr, key, ms, T, { focus });
  settle = () => vo.settleVoiceOver(sr, T); context = vo.captureContext;
  stop = async () => { await vo.stopVoiceOver(sr); await ctx.close(); };
} else {
  const { chromium } = await import('playwright');
  browser = await chromium.launch({ headless: reader === 'none', executablePath: process.env.CHROME_PATH || undefined });
  page = await browser.newPage();
  if (reader === 'nvda') {
    const nv = await import(`${A}/web/nvda`);
    sr = await nv.startNvda();
    press = (key) => nv.nvdaCommand(sr, 'press', key, T, { settle: true });
    type = (text) => nv.nvdaCommand(sr, 'type', text, T, { settle: true });
    listen = (key, ms) => nv.nvdaListen(sr, key, ms, T, { settle: true });
    settle = () => nv.settleNvda(sr, T); context = nv.captureContext;
    stop = () => nv.stopNvda(sr);
  } else {
    press = async (key) => { await page.keyboard.press(key); return []; };
    type = async (text) => { await page.keyboard.type(text); return []; };
    listen = async (key, ms) => { await page.keyboard.press(key); await new Promise((r) => setTimeout(r, ms)); return []; };
    settle = async () => [];
  }
}
const state = () => page.evaluate(() => { const a = document.activeElement; return { values: [...document.querySelectorAll('main input')].map((x) => x.value), pressed: document.querySelector('[aria-pressed]')?.getAttribute('aria-pressed'), focus: a.id || a.getAttribute('aria-label') || a.textContent.trim().slice(0, 30) || a.tagName, live: [...document.querySelectorAll('[role=status],[aria-live]')].map((x) => x.textContent) }; }).catch((e) => ({ error: e.message }));
const all = {};
const save = (extra = {}) => writeFileSync(`out/${reader}.json`, JSON.stringify({ reader, screenReaderVersion: sr?.version, browser: browser.version(), ...extra, pages: all }, null, 2));
let failed;
try {
  for (const [id, keys] of Object.entries(scenarios)) {
    if (process.argv[3] && !process.argv[3].split(',').includes(id)) continue;
    for (const variant of readdirSync(`snippets/${id}`).map((f) => f.replace('.html', '')).sort().reverse()) {
      const name = `${id}/${variant}`;
      const log = [];
      all[name] = { sha256: createHash('sha256').update(readFileSync(`snippets/${name}.html`, 'utf8').replaceAll('\r\n', '\n')).digest('hex'), steps: log };
      const open = () => page.goto(`${base}/${name}`, { waitUntil: 'load' });
      // A page that is reloading itself can take the place of the next one.
      const response = await open() ?? await open();
      if (!response?.ok()) throw new Error(`${name} did not load`);
      await page.bringToFront();
      await settle();
      await page.locator('#start').click();
      await settle();
      for (const step of keys) {
        const said = typeof step === 'string' ? await press(step) : step.type ? await type(step.type) : await listen(step.key, step.listenMs);
        log.push({ step, said, context: context(said), ...(await state()) });
        console.log(name, JSON.stringify(log.at(-1)));
      }
      save();
    }
  }
} catch (error) { failed = error; console.error(error); }
try { await stop(); } catch (error) { console.error(error); }
await browser.close().catch(() => {});
server.close();
save({ failed: failed?.message });
process.exit(failed ? 1 : 0);
