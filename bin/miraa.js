#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { pathToFileURL } = require('node:url');
const { scan, SIZES } = require('../src/scan');
const report = require('../src/report');
const RULES = require('../src/rules');

const HELP = `miraa: find Arabic and right-to-left bugs on web pages

  miraa <url or file.html>... [options]

  --size phone|desktop   check one screen size (default: both)
  --wait-for <css>       check only once an element matching this is visible;
                         the page fails if none is after 30 seconds
  --out <dir>            where to write report.html (default: miraa-report)
  --json                 print the results as JSON, write nothing
  --strict               warnings fail the run too

Exit code: 0 clean, 1 problems found, 2 could not check.`;

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { size: { type: 'string' }, 'wait-for': { type: 'string' }, out: { type: 'string', default: 'miraa-report' }, json: { type: 'boolean' }, strict: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
  if (values.help || !positionals.length) { console.log(HELP); return values.help ? 0 : 2; }
  if (values.size && !Object.hasOwn(SIZES, values.size)) { console.error('--size must be phone or desktop'); return 2; }
  if (values['wait-for'] !== undefined && !values['wait-for'].trim()) { console.error('--wait-for needs a CSS selector'); return 2; }
  const urls = positionals.map((p) => (/^(https?|file):/i.test(p) ? p : fs.existsSync(p) ? pathToFileURL(path.resolve(p)).href : `https://${p}`));
  const results = await scan(urls, { sizes: values.size ? [values.size] : undefined, shots: !values.json, waitFor: values['wait-for'] });
  const all = results.flatMap((r) => r.findings);
  const errors = all.filter((f) => f.level === 'error').length;
  if (values.json) console.log(JSON.stringify(results, null, 2));
  else {
    for (const r of results) {
      console.log(`\n${r.url} (${r.size})`);
      if (r.failed) console.log(`  could not check: ${r.failed}`);
      else if (!r.findings.length) console.log('  no problems found');
      for (const f of r.findings) console.log(`  ${f.level === 'error' ? '✗' : '!'} ${f.rule}  ${f.tag}  "${f.text}"\n      fix: ${RULES[f.rule].en[1]}`);
    }
    fs.mkdirSync(values.out, { recursive: true });
    fs.writeFileSync(path.join(values.out, 'report.html'), report(results));
    console.log(`\n${errors} errors, ${all.length - errors} warnings. Report: ${path.join(values.out, 'report.html')}`);
  }
  if (results.some((r) => r.failed)) return 2;
  return errors || (values.strict && all.length) ? 1 : 0;
}
main().then((code) => { process.exitCode = code; }, (error) => { console.error(error.message); process.exitCode = 2; });
