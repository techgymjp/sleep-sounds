// シェアしたときのカードの画像（ogp.jpg、1200×630）を作る。文字は入れない（全言語で共通に使うため）
//   NODE_PATH=$(npm root -g) node scripts/make-ogp.js ogp.jpg   （Playwright が必要）
const { chromium } = require('playwright');
const out = process.argv[2] || 'ogp.jpg';
// 文字なしの絵: 夜空・三日月・星・雨・波・音の波紋
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 90 }, () => `<circle cx="${(rnd()*1200).toFixed(0)}" cy="${(rnd()*360).toFixed(0)}" r="${(rnd()*1.8+0.6).toFixed(1)}" fill="#fff" opacity="${(rnd()*0.6+0.3).toFixed(2)}"/>`).join('');
const sparkle = (x, y, s) => `<path d="M${x} ${y-s} Q${x} ${y} ${x+s} ${y} Q${x} ${y} ${x} ${y+s} Q${x} ${y} ${x-s} ${y} Q${x} ${y} ${x} ${y-s}Z" fill="#fff8d0"/>`;
const rain = Array.from({ length: 70 }, () => { const x = rnd()*1300-50, y = rnd()*470, l = 18 + rnd()*22; return `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x-l*0.25).toFixed(0)}" y2="${(y+l).toFixed(0)}" stroke="#9fd8ff" stroke-width="2.2" stroke-linecap="round" opacity="${(rnd()*0.35+0.2).toFixed(2)}"/>`; }).join('');
const wave = (y, amp, len, color, op) => { let d = `M-20 ${y}`; for (let x = -20; x <= 1240; x += len) d += ` q${len/4} ${-amp} ${len/2} 0 t${len/2} 0`; d += ` V640 H-20Z`; return `<path d="${d}" fill="${color}" opacity="${op}"/>`; };
const rings = [0,1,2,3].map(i => `<circle cx="600" cy="250" r="${190 + i*55}" fill="none" stroke="#7fd4ff" stroke-width="${3 - i*0.5}" opacity="${0.32 - i*0.07}"/>`).join('');
const html = `<!doctype html><html><body style="margin:0"><svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
<defs>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1440"/><stop offset=".6" stop-color="#233a8f"/><stop offset="1" stop-color="#2f56b8"/></linearGradient>
 <radialGradient id="glow" cx="600" cy="250" r="330" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3b0" stop-opacity=".55"/><stop offset=".45" stop-color="#ffe08a" stop-opacity=".18"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>
 <radialGradient id="moonfill" cx="540" cy="200" r="220" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6c8"/><stop offset="1" stop-color="#ffd76a"/></radialGradient>
 <mask id="crescent"><rect width="1200" height="630" fill="#000"/><circle cx="600" cy="250" r="150" fill="#fff"/><circle cx="670" cy="200" r="130" fill="#000"/></mask>
</defs>
<rect width="1200" height="630" fill="url(#sky)"/>
${stars}
<circle cx="600" cy="250" r="330" fill="url(#glow)"/>
${rings}
<g mask="url(#crescent)"><circle cx="600" cy="250" r="150" fill="url(#moonfill)"/></g>
${sparkle(800,150,26)}${sparkle(380,120,18)}${sparkle(900,300,14)}${sparkle(300,300,12)}
${rain}
${wave(470, 34, 240, '#3fa9e8', .55)}
${wave(510, 30, 200, '#2b86cf', .75)}
${wave(555, 26, 260, '#1d5fa8', .95)}
${wave(595, 20, 220, '#123f7a', 1)}
</svg></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html); await p.screenshot({ path: out, type: 'jpeg', quality: 88 }); await b.close(); })();
