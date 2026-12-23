// 画面の言語（15 言語）。言語ごとの文字は js/lang/<言語>.js にある
//   ・最初は端末の言語で選ぶ（対応していない言語なら英語）
//   ・画面上の「言語」で切り替えられる（選んだ言語は端末に保存する）
//   ・アラビア語は右から左（dir="rtl"）
(() => {
  const KEY = 'sleepSounds.lang';
  window.LANG_ORDER = ['ja', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
  const has = c => !!(window.LANGS && window.LANGS[c]);

  function fromDevice() {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (const raw of list) {
      const l = String(raw).toLowerCase();
      if (l.startsWith('zh')) return 'zh-TW';         // 中国語は繁体字だけ用意している
      let base = l.split('-')[0];
      if (base === 'in') base = 'id';                 // 古い Android はインドネシア語を in と返す
      if (has(base)) return base;
    }
    return 'en';
  }

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  window.LANG = has(saved) ? saved : fromDevice();

  // t('key') … いまの言語の文字。{n} などは vars で埋める。ない文字は英語で出す
  window.t = (key, vars) => {
    let s = (window.LANGS[window.LANG].s[key] ?? window.LANGS.en.s[key] ?? key);
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
    return s;
  };

  function applyDocument() {
    document.documentElement.lang = window.LANG;
    document.documentElement.dir = window.LANGS[window.LANG].dir || 'ltr';
  }

  // 言語を切り替える。画面は 'langchange' を受けて文字を書き直す
  window.setLang = code => {
    if (!has(code) || code === window.LANG) return;
    window.LANG = code;
    try { localStorage.setItem(KEY, code); } catch (e) {}
    applyDocument();
    document.dispatchEvent(new Event('langchange'));
  };

  applyDocument();
})();
