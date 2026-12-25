// 「この音をシェア」: いまの音の組み合わせを Web 版（GitHub Pages）の URL にして共有する
//   URL の形: https://techgymjp.github.io/sleep-sounds/?mix=rain_70_700,brown_30&v=70
//     mix … オンの音を「音の id_つまみの値_つまみの値…」でカンマ区切り（値の順は main.js の MODS の params の順）
//     v   … マスター音量
//   この URL を開くと、同じ音がオンになった状態で始まる（ブラウザは勝手に鳴らせないので ▶ を押してもらう）
// 共有の文には 15 言語とも #techgym を付ける（X はハッシュタグ欄に入れて、文には書かない＝二重にならない）
// Web 版: X・LINE・リンクのコピー（スマホのブラウザなら端末の共有メニューも）
// アプリ: 端末の共有メニュー（@capacitor/share）
(() => {
  const WEB_URL = 'https://techgymjp.github.io/sleep-sounds/';
  const TAG = 'techgym';
  const S = window.Sound;

  // ── URL を作る・読む ──────────────────────────────────────────────────
  function shareUrl() {
    const mix = S.mods.filter(d => S.active[d.id])
      .map(d => [d.id, ...d.params.map(p => +S.params[d.id][p.id].toFixed(2))].join('_'))
      .join(',');
    return `${WEB_URL}?mix=${mix}&v=${S.masterVol}`;
  }

  function readUrl() {
    const q = new URLSearchParams(location.search);
    const raw = q.get('mix');
    if (!raw) return false;
    const mix = {};
    for (const part of raw.split(',')) {
      const [id, ...vals] = part.split('_');
      const def = S.mods.find(d => d.id === id);
      if (!def) continue;
      mix[id] = {};
      def.params.forEach((p, i) => { const v = parseFloat(vals[i]); if (isFinite(v)) mix[id][p.id] = v; });
    }
    if (!Object.keys(mix).length) return false;
    const v = parseInt(q.get('v'), 10);
    S.loadMix(mix, isFinite(v) ? v : null);
    return true;
  }

  // 共有の文に入れる名前: プリセットと同じならその名前、違えば音の名前を「+」でつなぐ
  function mixName() {
    const p = S.matchPreset();
    if (p) return t(p.name).replace(/^\S+\s+/, '');   // 先頭の絵文字（🌙 など）は外す
    return S.mods.filter(d => S.active[d.id]).map(d => t(d.name)).join(' + ');
  }

  // ── 画面 ──────────────────────────────────────────────────────────────
  const btn = $('shareBtn'), panel = $('sharePanel'), msg = $('shareMsg');
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const NativeShare = native && cap.Plugins && cap.Plugins.Share;

  function flash(text) {
    msg.textContent = text;
    msg.classList.remove('hidden');
    clearTimeout(flash.timer);
    flash.timer = setTimeout(() => msg.classList.add('hidden'), 2500);
  }

  // 何もオンでなければ（最初の状態など）「深い眠り」をシェアする
  function ensureSomething() {
    if (!S.mods.some(d => S.active[d.id])) S.loadMix(PRESETS[0].mods, null);
  }

  btn.addEventListener('click', async () => {
    ensureSomething();
    const text = t('shareText', { mix: mixName() });
    const url = shareUrl();
    if (NativeShare) {
      try { await NativeShare.share({ title: t('appName'), text: `${text} #${TAG}\n${url}`, dialogTitle: t('share') }); } catch (e) {}
      return;
    }
    panel.classList.toggle('hidden');
  });

  function open(href) { window.open(href, '_blank', 'noopener'); }

  $('shareX').addEventListener('click', () => {
    const text = t('shareText', { mix: mixName() });
    open(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl())}&hashtags=${TAG}`);
  });
  $('shareLine').addEventListener('click', () => {
    const text = t('shareText', { mix: mixName() });
    open(`https://line.me/R/share?text=${encodeURIComponent(`${text} #${TAG}\n${shareUrl()}`)}`);
  });
  $('shareCopy').addEventListener('click', async () => {
    const url = shareUrl();
    try { await navigator.clipboard.writeText(url); flash(t('copied')); }
    catch (e) { window.prompt(t('copyLink'), url); }
  });
  // スマホのブラウザなど、端末の共有メニューが使えるときだけ「その他」を出す
  const more = $('shareMore');
  if (navigator.share) {
    more.classList.remove('hidden');
    more.addEventListener('click', async () => {
      const text = t('shareText', { mix: mixName() });
      try { await navigator.share({ title: t('appName'), text: `${text} #${TAG}`, url: shareUrl() }); } catch (e) {}
    });
  }

  // シェアされた URL で開いたら、その音を並べて「▶ を押すと流れます」と出す
  if (readUrl()) {
    const hint = $('sharedHint');
    hint.classList.remove('hidden');
    const hide = () => hint.classList.add('hidden');
    $('playBtn').addEventListener('click', hide, { once: true });
    document.querySelectorAll('.preset-btn').forEach(b => b.addEventListener('click', hide, { once: true }));
  }
})();
