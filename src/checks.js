'use strict';
// Runs inside the page, so it must not use anything from outside its own body.
module.exports = function checks() {
  const AR = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const found = [];
  let count = 0;
  const add = (rule, level, el, text) => {
    if (found.filter((f) => f.rule === rule).length >= 20) return;
    const id = el.dataset.miraa || (el.dataset.miraa = String(++count));
    if (found.some((f) => f.rule === rule && f.id === id && f.text === text)) return;
    found.push({ rule, level, id, tag: el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : ''), text: text.replace(/\s+/g, ' ').trim().slice(0, 80) });
  };
  const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getClientRects().length > 0;

  // Left-to-right pieces (phones, dates, codes, names such as .NET): are their characters drawn in the order they were written?
  // Returns whether any is not, and reports it on `el` when there is one.
  const PIECE = /https?:\/\/[!-~]+|(?:(?<![^\s(])[.@](?=[A-Za-z])|[+#\-(])?[A-Za-z0-9](?:[A-Za-z0-9 +\-().\/:#%_@]*[A-Za-z0-9+#)%])?[+#%]*/g;
  // "!" after a name usually ends the sentence, and is then right where it is. In these it belongs to the name.
  const NAME = /\b(?:Yahoo|Joomla|Kahoot)!/g;
  const checkOrder = (node, el) => {
    let bad = false;
    const pieces = [...node.data.matchAll(PIECE)].filter((m) => /^[.@]|[+#\- \/:%]/.test(m[0]));
    for (const m of [...pieces, ...node.data.matchAll(NAME)]) {
      const piece = m[0];
      const boxes = [];
      for (let i = 0; i < piece.length; i++) {
        if (' ()'.includes(piece[i])) continue; // brackets are mirrored on purpose in right-to-left text
        const range = document.createRange();
        range.setStart(node, m.index + i);
        range.setEnd(node, m.index + i + 1);
        const r = range.getBoundingClientRect();
        if (r.width) boxes.push(r);
      }
      const scrambled = boxes.some((r, i) => i && Math.abs(r.top - boxes[i - 1].top) < r.height / 2 && r.left < boxes[i - 1].left - 0.5);
      if (!scrambled) continue;
      bad = true;
      // "10 - 20" read from right to left can be intended, so plain number lists are only a warning.
      const rangeLike = /^\d+(?: ?- ?\d+)$/.test(piece);
      if (el) add('scrambled-text', rangeLike ? 'warning' : 'error', el, piece);
    }
    return bad;
  };

  let arabicRtl = 0, arabicLtr = 0, latin = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement, text = node.data;
    if (!text.trim() || el.closest('script,style,noscript,textarea,select') || !visible(el)) continue;
    const style = getComputedStyle(el);
    const letters = (text.match(new RegExp(AR, 'g')) || []).length;
    if (style.direction === 'rtl') arabicRtl += letters; else arabicLtr += letters;
    latin += (text.match(/[A-Za-z]/g) || []).length;
    if (AR.test(text) && parseFloat(style.letterSpacing) >= 1 && el.getClientRects()[0].width > 1) add('letter-spacing', 'warning', el, text);
    if (style.direction !== 'rtl') continue;
    if (AR.test(text) && style.textAlign === 'left') add('text-align-left', 'warning', el, text);
    if (AR.test(text) && /[\u2190\u2192\u21D0\u21D2\u279C\u27F5\u27F6]/.test(text)) add('arrow-direction', 'warning', el, text);

    checkOrder(node, el);
  }

  // The browser does not say where the characters inside a field are drawn, so draw the same text in a hidden copy.
  const TYPES = ['text', 'search', 'tel', 'url', 'email'];
  // What people type in fields that are meant for left-to-right values.
  const SAMPLES = [
    [/^tel|phone|mobile/i, '+213 555 12 34 56'],
    [/^cc-number|card-?number/i, '4242 4242 4242 4242'],
    [/^url|website/i, 'https://example.com/'],
  ];
  const copy = document.createElement('div');
  document.body.append(copy);
  for (const el of document.querySelectorAll('input,textarea')) {
    if ((el.localName === 'input' && !TYPES.includes(el.type)) || !visible(el)) continue;
    const inOrder = (text, style, target) => {
      copy.style.cssText = `position:fixed;top:0;left:0;visibility:hidden;white-space:pre;font:${style.font};direction:${style.direction};unicode-bidi:${style.unicodeBidi}`;
      copy.textContent = text;
      return style.direction !== 'rtl' || !checkOrder(copy.firstChild, target);
    };
    const style = getComputedStyle(el);
    const text = el.value || el.placeholder;
    if (text && !inOrder(text, el.value ? style : getComputedStyle(el, '::placeholder'), el)) continue;
    if (el.value || el.localName !== 'input' || el.dir === 'auto') continue;
    const hints = [el.type, el.inputMode, ...el.autocomplete.split(' '), el.name, el.id];
    const sample = SAMPLES.find(([hint]) => hints.some((h) => hint.test(h)))?.[1];
    if (sample && !inOrder(sample, style, null)) add('input-direction', 'warning', el, sample);
  }
  copy.remove();

  // Many sites set the direction on inner blocks, so count where the Arabic text really sits.
  if (arabicLtr > 20 && arabicLtr > arabicRtl && arabicLtr > latin) add('page-direction', 'error', document.body, 'most Arabic text is laid out left to right');

  const width = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > width + 1) {
    const out = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > width + 1); };
    // Content inside a box that clips or scrolls (a carousel, a wide table) does not move the page.
    const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false; };
    const all = [...document.body.querySelectorAll('*')].filter((el) => visible(el) && out(el) && !clipped(el));
    for (const el of all.filter((e) => !all.includes(e.parentElement)).slice(0, 5)) add('overflow', 'error', el, el.innerText || '');
    if (!all.length) add('overflow', 'error', document.body, 'the page scrolls sideways');
  }
  return found;
};
