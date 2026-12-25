# Miraa · مرآة

[![Tests](https://github.com/benchachourb/miraa/actions/workflows/tests.yml/badge.svg)](https://github.com/benchachourb/miraa/actions/workflows/tests.yml)

Find Arabic and right-to-left bugs on real web pages. Miraa opens your page in a browser at phone and desktop size, looks at what is actually drawn, and writes a report with a picture of each problem.

أداة تفتح صفحتك في متصفح وتكشف أخطاء العربية فيها، ثم تعطيك تقريرًا بصورة لكل خطأ وطريقة إصلاحه.

```bash
npm install -g github:benchachourb/miraa
npx playwright install chromium

miraa https://example.com
miraa index.html --size phone
miraa https://example.com/orders --wait-for "td.date"
```

![Report](docs/report.png)

## What it checks

| Rule | Level | Problem |
|---|---|---|
| `scrambled-text` | error | A phone number, date, code or name is drawn in a different order than written, e.g. `+213 555 12` or `.NET`, in text and in form fields |
| `word-order` | error or warning | An Arabic sentence with a Latin name in it, such as `تسجيل الدخول عبر Google الآن`, sits in a left-to-right box, so its words are drawn in the wrong order. A warning when the name comes first or last |
| `overflow` | error | Something sticks out and the page scrolls sideways |
| `page-direction` | error | Most of the Arabic text is laid out left to right |
| `input-direction` | warning | An empty phone, card number or URL field where what people type will be shown in the wrong order |
| `letter-spacing` | warning | Spacing on Arabic text, which can break letter joins in some browsers |
| `text-align-left` | warning | Arabic text forced to the left |
| `arrow-direction` | warning | Arrow characters, which do not flip in right-to-left text |

`scrambled-text` compares the position of every character on screen with the order you wrote it, so it reports what a reader sees rather than guessing from the CSS. A plain range such as `10 - 20` is only a warning.

## Content that loads later

Miraa waits for the page to load and for the network to go quiet, for up to 5 seconds. If your data comes later, name an element that only exists once it is there: `--wait-for "td.date"`. Pick something inside the data, not the table around it, which may be visible while still empty. If nothing visible matches after 30 seconds, the page counts as not checked and the exit code is `2`, so an empty table never passes as clean.

## In CI

The exit code is `0` when clean, `1` when there are errors (with `--strict`, warnings too) and `2` when a page could not be checked.

```yaml
- run: npm install -g github:benchachourb/miraa && npx playwright install --with-deps chromium
- run: miraa http://localhost:3000
```

## Limits

- It checks the pages you give it. It does not follow links or click anything.
- A `!` after a Latin name is not reported, because it usually ends the sentence. Only `Yahoo!`, `Joomla!` and `Kahoot!` are known names.
- It uses Chromium only, so bugs that appear only in Safari or Firefox are missed.
- Warnings need a human eye: an arrow may point the right way already.

## Develop

```bash
npm install
npx playwright install chromium
npm test
```
