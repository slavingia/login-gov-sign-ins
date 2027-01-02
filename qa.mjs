// Types a birth date into the field with a real screen reader running, and records what it said
// and what the field held after each key. Usage: node qa.mjs nvda|voiceover|none
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const reader = process.argv[2] ?? 'none';
mkdirSync('out', { recursive: true });
const server = createServer((req, res) => {
  const name = req.url.split('?')[0].slice(1);
  try { const body = readFileSync(`pages/${name}`); res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8'); res.end(body); } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const A = '@irs-public/aloud';
let browser, page, sr, press, settle, stop = async () => {};
const T = 30000;
if (reader === 'voiceover') {
  const vo = await import(`${A}/web/voiceover`);
  const { safari } = await import(`${A}/src/web/safari.mjs`);
  browser = await safari.launch();
  const context = await browser.newContext({ viewport: { width: 1024, height: 600 } });
  page = await context.newPage();
  sr = await vo.startVoiceOver();
  const focus = () => page.evaluate(() => ({ title: document.title, focused: Boolean(document.activeElement && document.activeElement !== document.body) }));
  press = (key) => vo.voiceOverCommand(sr, 'press', key, T, { focus });
  settle = () => vo.settleVoiceOver(sr, T);
  stop = async () => { await vo.stopVoiceOver(sr); await context.close(); };
} else {
  const { chromium } = await import('playwright');
  browser = await chromium.launch({ headless: reader === 'none', executablePath: process.env.CHROME_PATH || undefined });
  page = await browser.newPage();
  if (reader === 'nvda') {
    const nv = await import(`${A}/web/nvda`);
    sr = await nv.startNvda();
    press = (key) => nv.nvdaCommand(sr, 'press', key, T, { settle: true });
    settle = () => nv.settleNvda(sr, T);
    stop = () => nv.stopNvda(sr);
  } else { press = async (key) => { await page.keyboard.press(key); return []; }; settle = async () => []; }
}
const state = () => page.evaluate(() => { const i = document.querySelector('[data-nds-date-single] input'); return { value: i.value, caret: i.selectionStart, rewrites: window.rewrites, parts: [...document.querySelectorAll('.validated-field__input')].map((x) => x.value).join('-'), focus: document.activeElement.id.replace(/[0-9a-f-]{8,}/, '') || document.activeElement.tagName }; });
const keys = { type: [...'04281986'], correct: ['Backspace', 'Backspace', '7', '9'], leave: ['Tab'], back: ['Shift+Tab'],
  // Change only the day in the finished date, 28 to 15.
  day: ['ArrowRight', ...Array(7).fill('ArrowLeft'), 'Backspace', 'Backspace', '1', '5'], leaveAgain: ['Tab'] };
const all = {};
let failed;
try {
  for (const variant of ['before', 'after']) {
    const log = (all[variant] = []);
    const response = await page.goto(`${base}/${variant}.html`, { waitUntil: 'load' });
    if (!response.ok()) throw new Error('page did not load');
    await page.bringToFront();
    await settle();
    await page.locator('#start').click();
    await settle();
    const go = async (phase, key) => { const said = await press(key); log.push({ phase, key, said, ...(await state()) }); console.log(variant, JSON.stringify(log.at(-1))); };
    await go('enter', 'Tab');
    for (const [phase, list] of Object.entries(keys)) for (const key of list) await go(phase, key);
    writeFileSync(`out/${reader}.json`, JSON.stringify(all, null, 2));
  }
} catch (error) { failed = error; console.error(error); }
try { await stop(); } catch (error) { console.error(error); }
await browser.close().catch(() => {});
server.close();
writeFileSync(`out/${reader}.json`, JSON.stringify({ screenReaderVersion: sr?.version, browser: browser.version(), ...all }, null, 2));
process.exit(failed ? 1 : 0);
