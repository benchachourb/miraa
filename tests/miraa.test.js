'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const { scan } = require('../src/scan');
const report = require('../src/report');

const url = (name) => pathToFileURL(path.join(__dirname, 'fixtures', name)).href;

test('finds each planted bug', async () => {
  const [result] = await scan([url('bad.html')], { sizes: ['phone'] });
  const rules = new Set(result.findings.map((f) => f.rule));
  assert.deepStrictEqual([...rules].sort(), ['arrow-direction', 'letter-spacing', 'overflow', 'scrambled-text', 'text-align-left']);
  const scrambled = result.findings.filter((f) => f.rule === 'scrambled-text').map((f) => f.text);
  assert.ok(scrambled.some((t) => t.startsWith('+213')), scrambled.join());
  assert.ok(scrambled.includes('2026-12-24'), scrambled.join());
});

test('says nothing about the fixed page', async () => {
  const results = await scan([url('good.html')]);
  assert.deepStrictEqual(results.flatMap((r) => r.findings), []);
});

test('flags an Arabic page with no direction', async () => {
  const page = 'data:text/html;charset=utf-8,' + encodeURIComponent('<p>هذه صفحة عربية كاملة نسي صاحبها أن يحدد اتجاهها</p>');
  const [result] = await scan([page], { sizes: ['desktop'] });
  assert.deepStrictEqual(result.findings.map((f) => f.rule), ['page-direction']);
});

test('accepts direction set on an inner block, and clipped carousels', async () => {
  const html = '<meta name="viewport" content="width=device-width"><div dir="rtl"><p>هذه صفحة عربية وضع صاحبها الاتجاه على العنصر الداخلي</p><div style="overflow:hidden"><div style="width:2000px">شريط متحرك</div></div></div>';
  const [result] = await scan(['data:text/html;charset=utf-8,' + encodeURIComponent(html)], { sizes: ['phone'] });
  assert.deepStrictEqual(result.findings, []);
});

test('report escapes page text', () => {
  const html = report([{ url: 'x', size: 'phone', findings: [{ rule: 'overflow', level: 'error', tag: 'div', text: '<script>alert(1)</script>' }] }]);
  assert.ok(!html.includes('<script>'));
});

test('exit codes: clean, problems, unreachable', () => {
  const run = (target) => spawnSync(process.execPath, [path.join(__dirname, '..', 'bin', 'miraa.js'), target, '--json']).status;
  assert.strictEqual(run(url('good.html')), 0);
  assert.strictEqual(run(url('bad.html')), 1);
  assert.strictEqual(run(url('missing.html')), 2);
});
