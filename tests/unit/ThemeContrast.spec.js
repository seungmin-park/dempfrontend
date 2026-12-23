import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The theme owns every color, so contrast is checked once here instead of on each screen.
const file = resolve(process.cwd(), 'src/assets/styles/tokens.css');
const source = existsSync(file) ? readFileSync(file, 'utf8') : '';

function readTokens(css) {
  return Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(([, name, value]) => [name, value]));
}
const [lightCss, darkCss = ''] = source.split('@media (prefers-color-scheme: dark)');
const light = readTokens(lightCss);
const themes = { 라이트: light, 다크: { ...light, ...readTokens(darkCss.split('@media')[0]) } };

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255)
    .map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(first, second) {
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

const textPairs = [
  ...['ink', 'muted', 'meta', 'primary', 'danger'].flatMap(text => ['canvas', 'surface', 'field'].map(background => [text, background])),
  ['on-fill', 'primary-fill'], ['on-fill', 'primary-fill-hover'], ['on-fill', 'danger-fill'],
  ['primary', 'primary-soft'], ['danger', 'danger-soft'], ['success', 'success-soft'],
  ['info', 'info-soft'], ['learn', 'learn-soft'], ['muted', 'neutral-soft'],
];

const inBothThemes = rows => Object.keys(themes).flatMap(name => rows.map(row => [name, ...row]));

test.each(inBothThemes(textPairs))('%s 모드: %s 글자는 %s 배경에서 4.5:1 이상으로 읽힌다', (name, text, background) => {
  const tokens = themes[name];
  expect(tokens[text], `--${text}`).toBeDefined();
  expect(tokens[background], `--${background}`).toBeDefined();
  expect(contrast(tokens[text], tokens[background])).toBeGreaterThanOrEqual(4.5);
});

test.each(inBothThemes([['canvas'], ['surface']]))('%s 모드: 키보드 포커스 표시는 %s 위에서 3:1 이상으로 구분된다', (name, background) => {
  expect(themes[name].focus).toBeDefined();
  expect(contrast(themes[name].focus, themes[name][background])).toBeGreaterThanOrEqual(3);
});

test('다크 모드는 라이트 모드와 다른 배경과 글자색을 사용한다', () => {
  expect(themes.다크.canvas).not.toBe(themes.라이트.canvas);
  expect(themes.다크.ink).not.toBe(themes.라이트.ink);
});
