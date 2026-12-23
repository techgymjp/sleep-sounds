// Google Play 用の画像を 15 言語分作る（Playwright が必要）
//   npm run build
//   FONT_DIR=<@fontsource を入れた node_modules/@fontsource> node scripts/store-play.js
// 必要なフォント: @fontsource/noto-sans, noto-sans-jp, noto-sans-kr, noto-sans-tc, noto-sans-thai, noto-sans-arabic
// 出力（play-publisher が読む場所）:
//   docs/store/play/<locale>/screenshots/1.jpg〜4.jpg … 1080 × 1920。その言語のアプリ画面の上に見出し
//   docs/store/play/<locale>/feature-graphic.png     … 1024 × 500（透過なし）。その言語のタイトル
// 見出し・タイトルは docs/store/listings/listings.json の screenshots / title を使う
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const appUrl = 'file://' + path.join(root, 'www', 'index.html');
const FONT_DIR = process.env.FONT_DIR;
if (!FONT_DIR || !fs.existsSync(path.join(FONT_DIR, 'noto-sans-thai'))) {
  console.error('FONT_DIR に @fontsource のフォルダを指定してください');
  process.exit(1);
}
const listings = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'store', 'listings', 'listings.json'), 'utf8'));

// Google Play の言語コード → アプリの言語
const APP_LANG = {
  'ja-JP': 'ja', 'en-US': 'en', 'es-419': 'es', 'pt-BR': 'pt', 'de-DE': 'de', 'fr-FR': 'fr', 'it-IT': 'it',
  'ko-KR': 'ko', 'zh-TW': 'zh-TW', 'id': 'id', 'ru-RU': 'ru', 'vi': 'vi', 'tr-TR': 'tr', 'th': 'th', 'ar': 'ar',
};
const FAMILY = {
  ja: "'Noto Sans JP'", ko: "'Noto Sans KR'", 'zh-TW': "'Noto Sans TC'",
  th: "'Noto Sans Thai','Noto Sans'", ar: "'Noto Sans Arabic','Noto Sans'",
};
const family = l => `${FAMILY[l] || "'Noto Sans'"},'Noto Sans JP',sans-serif`;
const fontLinks = ['noto-sans', 'noto-sans-jp', 'noto-sans-kr', 'noto-sans-tc', 'noto-sans-thai', 'noto-sans-arabic']
  .flatMap(f => ['400', '600', '700'].map(w => `file://${path.join(FONT_DIR, f, w + '.css')}`));

// 1 枚目〜4 枚目の場面（1 枚目がいちばんの見どころ: 雨音を鳴らしているところ）
const scenes = [
  async p => { await p.click('.preset-btn[data-id=rain]'); },
  async p => {
    await p.click('.preset-btn[data-id=ocean]');
    await p.click('#tog-fire + .tog-sl');
    await p.evaluate(() => document.getElementById('card-ocean').scrollIntoView({ block: 'start' }));
  },
  async p => {
    await p.click('#tog-white + .tog-sl');
    await p.click('#tog-pink + .tog-sl');
    await p.evaluate(() => document.getElementById('card-white').scrollIntoView({ block: 'start' }));
  },
  async p => {
    await p.click('.preset-btn[data-id=sleep]');
    await p.click('.timer-btn[data-min="60"]');
    await p.evaluate(() => document.getElementById('timerRow').scrollIntoView({ block: 'start' }));
    await p.evaluate(() => window.scrollBy(0, -12));
  },
];

const W = 360, H = 640, S = 3;            // CSS px（3 倍で 1080 × 1920）
const BAND = [190, 150, 150, 150];        // 見出しの帯の高さ。1 枚目は大きく
const FONT = [34, 26, 26, 26];

(async () => {
  const b = await chromium.launch();
  const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets', 'icon-only.png')).toString('base64');
  for (const [locale, lang] of Object.entries(APP_LANG)) {
    const L = listings[locale];
    const dir = path.join(root, 'docs', 'store', 'play', locale);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, 'screenshots'), { recursive: true });
    const rtl = lang === 'ar';

    // スクリーンショット
    for (let i = 0; i < scenes.length; i++) {
      const p = await b.newPage({ viewport: { width: W, height: H - BAND[i] }, deviceScaleFactor: S, isMobile: true, hasTouch: true });
      await p.addInitScript(l => localStorage.setItem('sleepSounds.lang', l), lang);
      await p.goto(appUrl);
      for (const href of fontLinks) await p.addStyleTag({ url: href });
      await p.addStyleTag({ content: `body,button,select,input{font-family:${family(lang)} !important}` });
      await scenes[i](p);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(1500);
      const shot = (await p.screenshot()).toString('base64');
      await p.close();

      const c = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: S });
      await c.setContent(`<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
${fontLinks.map(h => `<link rel="stylesheet" href="${h}">`).join('')}
<style>
  *{margin:0;box-sizing:border-box}
  body{width:${W}px;height:${H}px;overflow:hidden;background:#080818}
  .band{height:${BAND[i]}px;display:flex;align-items:center;justify-content:center;padding:0 20px;text-align:center;
    background:radial-gradient(120% 140% at 50% 0%,#1d3566 0%,#0d1838 60%,#080f26 100%);border-bottom:1px solid rgba(79,195,247,.4);
    color:#f2f9ff;font-family:${family(lang)};font-weight:700;font-size:${FONT[i]}px;line-height:1.3;
    word-break:${lang === 'ja' ? 'auto-phrase' : lang === 'ko' ? 'keep-all' : 'normal'};text-wrap:balance}
  img{display:block;width:${W}px;height:${H - BAND[i]}px}
</style></head><body><div class="band"><div>${L.screenshots[i]}</div></div><img src="data:image/png;base64,${shot}"></body></html>`);
      await c.evaluate(() => document.fonts.ready);
      await c.waitForTimeout(200);
      await c.screenshot({ path: path.join(dir, 'screenshots', `${i + 1}.jpg`), type: 'jpeg', quality: 92 });
      await c.close();
    }

    // フィーチャーグラフィック（タイトルは「名前」と「- 以降 / : 以降」で 2 行に分ける）
    const esc = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const m = L.title.match(/^(.+?)(\s+-\s+|\s*:\s+|：)(.+)$/) || (lang === 'th' && L.title.match(/^(\S+)(\s+)(.+)$/)); // タイ語は最初の空白で分ける
    const titleHtml = m
      ? `<span>${esc(m[1] + (m[2].includes(':') ? (m[2].startsWith(' ') ? '\u00a0:' : ':') : m[2].includes('：') ? '：' : ''))}</span><span>${esc(m[3])}</span>`
      : `<span>${esc(L.title)}</span>`;
    const f = await b.newPage({ viewport: { width: 1024, height: 500 } });
    await f.setContent(`<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
${fontLinks.map(h => `<link rel="stylesheet" href="${h}">`).join('')}
<style>
  *{margin:0;box-sizing:border-box}
  body{width:1024px;height:500px;overflow:hidden;background:linear-gradient(135deg,#080818,#0d1b2a 60%,#0a1020);
    display:flex;align-items:center;gap:56px;padding:0 80px;font-family:${family(lang)};color:#cfeaf8}
  img{width:240px;height:240px;border-radius:52px;box-shadow:0 0 60px rgba(79,195,247,.3);flex-shrink:0}
  h1{font-weight:600;line-height:1.25;letter-spacing:.01em;word-break:${lang === 'ja' ? 'auto-phrase' : ['ko', 'th'].includes(lang) ? 'keep-all' : 'normal'};text-wrap:balance}
  h1 span{display:block}
  h1 span+span{font-size:.72em;font-weight:400;color:#8fc8e6;margin-top:.25em}
</style></head><body><img src="${icon}"><h1 id="t">${titleHtml}</h1></body></html>`);
    await f.evaluate(() => document.fonts.ready);
    // 1 行ずつに収まる大きさにする（収まらなければ 2 行まで）
    await f.evaluate(() => {
      const h = document.getElementById('t');
      const spans = [...h.children];
      const lines = el => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
      let size = 66;
      const fit = max => spans.every(sp => lines(sp) <= max) && h.scrollWidth <= h.clientWidth;
      h.style.fontSize = size + 'px';
      while (size > 44 && !fit(1)) { size -= 2; h.style.fontSize = size + 'px'; }
      while (size > 30 && !fit(2)) { size -= 2; h.style.fontSize = size + 'px'; }
    });
    await f.waitForTimeout(200);
    await f.screenshot({ path: path.join(dir, 'feature-graphic.png') });
    await f.close();
    console.log(`${locale}: 4 screenshots + feature graphic`);
  }
  await b.close();
})();
