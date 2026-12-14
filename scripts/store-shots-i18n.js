// Google Play 用のスクリーンショットを 15 言語分作る（上にその言語のキャプションの帯を入れる）
//   npm run build
//   FONT_DIR=<@fontsource を入れた node_modules/@fontsource> node scripts/store-shots-i18n.js
// 必要なフォント: @fontsource/noto-sans, noto-sans-jp, noto-sans-kr, noto-sans-tc, noto-sans-thai, noto-sans-arabic
// 出力: fastlane/metadata/android/<locale>/images/phoneScreenshots/1.png〜4.png（1080 × 1920）
// アプリの画面は、ja-JP は日本語、それ以外は英語（アプリが日本語と英語だけのため）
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

// 1 枚目〜4 枚目に写すもの（store-shots.js と同じ場面）
const scenes = [
  async p => { await p.click('.preset-btn[data-id=sleep]'); await p.click('.timer-btn[data-min="60"]'); },
  async p => {
    await p.click('.preset-btn[data-id=rain]'); await p.click('.timer-btn[data-min="30"]');
    await p.evaluate(() => document.getElementById('card-rain').scrollIntoView({ block: 'center' }));
  },
  async p => {
    await p.click('.preset-btn[data-id=campfire]');
    await p.evaluate(() => document.getElementById('card-fire').scrollIntoView({ block: 'center' }));
  },
  async p => {
    await p.click('.preset-btn[data-id=ocean]');
    await p.click('#tog-binaural + .tog-sl');
    await p.evaluate(() => document.getElementById('card-ocean').scrollIntoView({ block: 'start' }));
  },
];

// キャプション（アプリに実際にある機能だけ。1 枚 1 文）
const CAPTIONS = {
  'ja-JP': ['プリセットを押すだけで、眠りの音', '雨の強さも、音の細かさも自由に', '焚き火・波・ノイズなど8種類の音', '好きな音を重ねて、自分だけのミックス'],
  'en-US': ['Tap a preset and drift off to sleep', "Adjust the rain's intensity and texture", '8 sounds: campfire, waves, noise and more', 'Layer sounds into your own mix'],
  'es-419': ['Toca un preset y duérmete', 'Ajusta la intensidad y textura de la lluvia', '8 sonidos: fogata, olas, ruido y más', 'Combina sonidos y crea tu propia mezcla'],
  'pt-BR': ['Toque em uma predefinição e durma', 'Ajuste a intensidade e a textura da chuva', '8 sons: fogueira, ondas, ruído e mais', 'Combine sons e crie sua própria mistura'],
  'de-DE': ['Voreinstellung antippen und einschlafen', 'Stärke und Klang des Regens anpassen', '8 Klänge: Lagerfeuer, Wellen, Rauschen u. v. m.', 'Klänge zu deinem eigenen Mix kombinieren'],
  'fr-FR': ['Touchez un préréglage et endormez-vous', 'Réglez l’intensité et la texture de la pluie', '8 sons : feu de camp, vagues, bruits et plus', 'Superposez les sons pour créer votre mix'],
  'it-IT': ['Tocca un preset e addormentati', 'Regola intensità e consistenza della pioggia', '8 suoni: falò, onde, rumori e altro', 'Sovrapponi i suoni e crea il tuo mix'],
  'ko-KR': ['프리셋을 누르면 바로 잠드는 소리', '빗소리의 세기와 질감을 자유롭게', '모닥불·파도·노이즈 등 8가지 소리', '원하는 소리를 겹쳐 나만의 믹스로'],
  'zh-TW': ['點一下預設，就能伴你入眠', '自由調整雨聲的強弱與質感', '營火、海浪、噪音等 8 種聲音', '自由疊加聲音，打造專屬組合'],
  'id': ['Ketuk preset dan mulai terlelap', 'Atur intensitas dan tekstur suara hujan', '8 suara: api unggun, ombak, derau, dan lainnya', 'Padukan suara jadi racikanmu sendiri'],
  'ru-RU': ['Выберите пресет и засыпайте', 'Настройте силу и звучание дождя', '8 звуков: костёр, волны, шумы и другие', 'Смешивайте звуки в свой микс'],
  'vi': ['Chạm một cài đặt sẵn và chìm vào giấc ngủ', 'Điều chỉnh độ lớn và chất âm của tiếng mưa', '8 âm thanh: lửa trại, sóng biển, tiếng ồn…', 'Phối các âm thanh thành bản mix của riêng bạn'],
  'tr-TR': ['Bir ön ayara dokunun ve uykuya dalın', 'Yağmurun şiddetini ve dokusunu ayarlayın', '8 ses: kamp ateşi, dalgalar, gürültü ve dahası', 'Sesleri katmanlayıp kendi karışımınızı yapın'],
  'th': ['แตะพรีเซ็ตแล้วหลับสบาย', 'ปรับความแรงและเนื้อเสียงของฝนได้', '8 เสียง: กองไฟ คลื่น นอยส์ และอื่น ๆ', 'ผสมเสียงที่ชอบเป็นมิกซ์ของคุณเอง'],
  'ar': ['اضغط على إعداد مسبق واستغرق في النوم', 'اضبط شدة صوت المطر وملمسه', '٨ أصوات: نار المخيم والأمواج والضوضاء وغيرها', 'امزج الأصوات لتصنع مزيجك الخاص'],
};

const FAMILY = {
  'ja-JP': "'Noto Sans JP'", 'ko-KR': "'Noto Sans KR'", 'zh-TW': "'Noto Sans TC'",
  'th': "'Noto Sans Thai', 'Noto Sans'", 'ar': "'Noto Sans Arabic', 'Noto Sans'",
};
const fontCss = ['noto-sans', 'noto-sans-jp', 'noto-sans-kr', 'noto-sans-tc', 'noto-sans-thai', 'noto-sans-arabic']
  .map(f => `<link rel="stylesheet" href="file://${path.join(FONT_DIR, f, '600.css')}">`).join('');

const W = 360, H = 640, BAND = 150, S = 3; // CSS px（3 倍で 1080 × 1920）

(async () => {
  const b = await chromium.launch();
  // 1) アプリの画面を撮る（日本語版と英語版）
  const raw = {};
  for (const ui of ['ja', 'en']) {
    raw[ui] = [];
    for (const run of scenes) {
      const p = await b.newPage({ viewport: { width: W, height: H - BAND }, deviceScaleFactor: S, isMobile: true, hasTouch: true, locale: ui === 'ja' ? 'ja-JP' : 'en-US' });
      await p.goto(appUrl);
      await run(p);
      await p.waitForTimeout(1500);
      raw[ui].push((await p.screenshot()).toString('base64'));
      await p.close();
    }
  }
  // 2) キャプションの帯と合わせる
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: S });
  for (const [locale, caps] of Object.entries(CAPTIONS)) {
    const dir = path.join(root, 'fastlane', 'metadata', 'android', locale, 'images', 'phoneScreenshots');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const shots = raw[locale === 'ja-JP' ? 'ja' : 'en'];
    const rtl = locale === 'ar';
    for (let i = 0; i < caps.length; i++) {
      await page.setContent(`<!doctype html><html lang="${locale}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">${fontCss}
<style>
  *{margin:0;box-sizing:border-box}
  body{width:${W}px;height:${H}px;overflow:hidden;background:#080818}
  .band{height:${BAND}px;display:flex;align-items:center;justify-content:center;padding:0 22px;text-align:center;
    background:linear-gradient(180deg,#14224a,#0b1430);border-bottom:1px solid rgba(79,195,247,.35);
    word-break:${locale === 'ja-JP' ? 'auto-phrase' : locale === 'ko-KR' ? 'keep-all' : 'normal'};
    color:#eaf6ff;font-family:${FAMILY[locale] || "'Noto Sans'"},sans-serif;font-weight:600;font-size:23px;line-height:1.35}
  img{display:block;width:${W}px;height:${H - BAND}px}
</style></head><body><div class="band"><div>${caps[i]}</div></div><img src="data:image/png;base64,${shots[i]}"></body></html>`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(dir, `${i + 1}.png`) });
    }
    console.log(`${locale}: ${caps.length} screenshots`);
  }
  await b.close();
})();
