'use strict';
const RULES = require('./rules');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

module.exports = function report(results) {
  const card = (f) => {
    const [ar, fix] = RULES[f.rule].ar, [en, enFix] = RULES[f.rule].en;
    return `<article class="${f.level}"><h3>${esc(ar)}</h3><p>${esc(fix)}</p><p class="en" dir="ltr">${esc(en)}. ${esc(enFix)}</p>
<p><code dir="ltr">${esc(f.tag)}</code> <bdi>${esc(f.text)}</bdi></p>${f.shot ? `<img alt="" src="data:image/png;base64,${f.shot}">` : ''}</article>`;
  };
  return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تقرير مرآة</title>
<style>body{margin:0 auto;max-width:760px;padding:24px 16px;background:#f4f1e8;color:#1c2130;font:16px/1.7 system-ui,sans-serif}
article{background:#fdfbf5;border:1px solid #d9d3c2;border-inline-start:3px solid #c4453a;border-radius:8px;padding:12px 16px;margin:12px 0}article.warning{border-inline-start-color:#1f45b8}
h1,h2,h3{margin:0 0 4px}h2{margin-top:32px;font-size:1.1rem;overflow-wrap:anywhere}h3{font-size:1rem}p{margin:4px 0}.en{color:#565c6b;font-size:.9rem;text-align:left}img{max-width:100%;border:1px solid #d9d3c2;margin-top:8px}code{overflow-wrap:anywhere}</style>
<h1>تقرير مرآة</h1>
${results.map((r) => `<h2 dir="ltr">${esc(r.url)} (${r.size})</h2>${r.failed ? `<p>تعذر فتح الصفحة: <bdi>${esc(r.failed)}</bdi></p>` : r.findings.map(card).join('') || '<p>لا أخطاء ✓</p>'}`).join('\n')}
</html>`;
};
