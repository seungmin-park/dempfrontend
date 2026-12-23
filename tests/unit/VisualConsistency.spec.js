import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Screens drift apart when each one restyles the same role, so the shared rules are checked at the source.
const styles = readdirSync(resolve(process.cwd(), 'src'), { recursive: true }).map(path => path.replaceAll('\\', '/'))
  .filter(path => /\.(vue|css)$/.test(path) && path !== 'assets/styles/tokens.css' && !path.startsWith('assets/fonts/'))
  .map(path => {
    const text = readFileSync(resolve(process.cwd(), 'src', path), 'utf8');
    const css = path.endsWith('.css') ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(match => match[1]).join('\n');
    return { path, css: css.replace(/\/\*[\s\S]*?\*\//g, '') };
  });

function declarations(property) {
  return styles.flatMap(({ path, css }) => [...css.matchAll(new RegExp(`(?<![\\w-])${property}:\\s*([^;}]+)`, 'g'))].map(match => ({ path, value: match[1].trim() })));
}

test('모서리는 토큰으로만 정해 같은 역할이 화면마다 다르게 둥글지 않다', () => {
  const radii = declarations('border-radius');
  expect(radii.length).toBeGreaterThan(30);
  expect(radii.filter(({ value }) => !/^(?:0|50%|var\(--radius-[\w-]+\))$/.test(value)).map(({ path, value }) => `${path}: ${value}`)).toEqual([]);
});

test('글자 크기는 토큰으로만 정한다', () => {
  const sizes = declarations('font-size');
  expect(sizes.length).toBeGreaterThan(50);
  expect(sizes.filter(({ value }) => !/^(?:inherit|var\(--text-[\w-]+\))$/.test(value)).map(({ path, value }) => `${path}: ${value}`)).toEqual([]);
});

test('화면 폭은 목록용과 읽기용 두 토큰만 사용한다', () => {
  const pages = styles.flatMap(({ path, css }) => [...css.matchAll(/([^{}]*\.(?:[\w]+-)?page(?![\w-])[^{}]*)\{([^{}]*)\}/g)].map(match => ({ path, body: match[2] })));
  const widths = pages.flatMap(({ path, body }) => [...body.matchAll(/max-width:\s*([^;}]+)/g)].map(match => ({ path, value: match[1].trim() })));
  expect(widths.length).toBeGreaterThan(0);
  expect(widths.filter(({ value }) => !/^var\(--page-(?:wide|reading)\)$/.test(value)).map(({ path, value }) => `${path}: ${value}`)).toEqual([]);
});

test('선택 탭의 모양은 한 곳에서만 정한다', () => {
  expect(styles.flatMap(({ path, css }) => [...css.matchAll(/var\(--segment\)/g)].map(() => path))).toEqual(['assets/styles/main.css']);
});
