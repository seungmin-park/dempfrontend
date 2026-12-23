import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

// The theme owns every color, so contrast is checked once here instead of on each screen.
const file = resolve(process.cwd(), 'src/assets/styles/tokens.css');
const source = existsSync(file) ? readFileSync(file, 'utf8') : '';

const pairs = [...source.matchAll(/--([\w-]+):\s*light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\);/gi)];
const shared = Object.fromEntries([...source.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map(([, name, value]) => [name, value]));
const themes = {
  라이트: { ...shared, ...Object.fromEntries(pairs.map(([, name, light]) => [name, light])) },
  다크: { ...shared, ...Object.fromEntries(pairs.map(([, name, , dark]) => [name, dark])) },
};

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
  ...['ink', 'meta'].map(text => [text, 'field-raised']),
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

test.each(inBothThemes([['field', 'surface'], ['field-raised', 'elevated']]))('%s 모드: 입력 칸 %s은 놓인 바탕 %s과 구분된다', (name, field, background) => {
  expect(themes[name][field]).toBeDefined();
  expect(contrast(themes[name][field], themes[name][background])).toBeGreaterThanOrEqual(1.15);
});

test('다크 모드는 라이트 모드와 다른 배경과 글자색을 사용한다', () => {
  expect(themes.다크.canvas).not.toBe(themes.라이트.canvas);
  expect(themes.다크.ink).not.toBe(themes.라이트.ink);
});

/** Literal colors ignore the chosen theme; url(...) covers inline SVG icons. */
function literalColors(path) {
  const text = readFileSync(resolve(process.cwd(), 'src', path), 'utf8');
  const styles = path.endsWith('.css') ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(match => match[1]).join('\n');
  const inStyles = styles.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '').match(/#[0-9a-f]{3,8}\b(?=[^{}]*[;}])|\b(?:rgb|hsl)a?\([^)]*\)|:[^;{}]*\b(?:white|black)\b(?=[^{}]*[;}])/gi) ?? [];
  const inCode = text.replace(styles, '').match(/#[0-9a-f]{6}\b|\brgba?\([^)]*\)/gi) ?? [];
  return [...inStyles, ...inCode].map(color => `${path}: ${color.trim()}`);
}

test('색은 tokens.css에만 적고 화면과 코드는 토큰 이름을 사용한다', () => {
  const files = readdirSync(resolve(process.cwd(), 'src'), { recursive: true }).map(path => path.replaceAll('\\', '/'))
    .filter(path => /\.(vue|css|ts)$/.test(path) && path !== 'assets/styles/tokens.css' && !path.startsWith('assets/fonts/'));
  expect(files.length).toBeGreaterThan(50);
  expect(files.flatMap(literalColors)).toEqual([]);
});

test('브라우저 주소창의 기본 색은 두 모드의 페이지 배경과 같다', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  for (const [scheme, name] of [['light', '라이트'], ['dark', '다크']]) {
    expect(html).toContain(`<meta name="theme-color" media="(prefers-color-scheme: ${scheme})" content="${themes[name].canvas}" />`);
  }
});
