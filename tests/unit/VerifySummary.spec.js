// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { failedTests, renderVerifySummary, stepAnnotation } from '../../scripts/verify-summary.mjs';

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

const passedSteps = [
  { name: 'contracts', exitCode: 0, durationMs: 500 },
  { name: 'types', exitCode: 0, durationMs: 2900 },
  { name: 'unit', exitCode: 0, durationMs: 20100 },
  { name: 'lint', exitCode: 0, durationMs: 2500 },
  { name: 'build', exitCode: 0, durationMs: 3500 },
  { name: 'browser', exitCode: 0, durationMs: 148600 },
];

test('모든 단계가 통과하면 단계별 결과·시간과 검사 개수를 표로 요약한다', () => {
  const markdown = renderVerifySummary({ success: true, steps: passedSteps, unit: { passed: 429 }, browser: { passed: 280 }, build: { sha256: 'abc123' } }, []);
  expect(markdown).toContain('## DEMP frontend verify: 통과');
  expect(markdown).toContain('| contracts | 통과 | 0.5s |');
  expect(markdown).toContain('| browser | 통과 | 148.6s |');
  expect(markdown).toContain('unit 429개 · browser 280개 통과');
  expect(markdown).not.toContain('실패한 테스트');
});

test('중간 단계가 실패하면 실패 단계를 제목에 밝히고 이후 단계는 실행 안 함으로 표시한다', () => {
  const steps = [...passedSteps.slice(0, 2), { name: 'unit', exitCode: 1, durationMs: 19000 }];
  const markdown = renderVerifySummary({ success: false, steps, error: 'unit failed: exit 1, signal null' }, []);
  expect(markdown).toContain('## DEMP frontend verify: 실패 (unit 단계)');
  expect(markdown).toContain('| unit | 실패 (exit 1) | 19.0s |');
  expect(markdown).toContain('| lint | 실행 안 함 | - |');
  expect(markdown).toContain('| browser | 실행 안 함 | - |');
});

test('단계 실행 뒤 결과 계약 검사에서 실패하면 그 오류를 원인으로 보여준다', () => {
  const markdown = renderVerifySummary({ success: false, steps: passedSteps, error: 'Missing required development browser flow' }, []);
  expect(markdown).toContain('## DEMP frontend verify: 실패 (결과 계약 검사)');
  expect(markdown).toContain('Missing required development browser flow');
});

test('단위·브라우저 보고서에서 실패한 테스트의 위치·이름·첫 오류 줄만 뽑는다', () => {
  const unit = { testResults: [{ name: '/repo/tests/unit/Detail.spec.js', assertionResults: [
    { fullName: '통과한 테스트', status: 'passed', failureMessages: [] },
    { fullName: '마감 배지를 보여준다', status: 'failed', failureMessages: ['AssertionError: expected false to be true\n    at Detail.spec.js:12'] },
  ] }] };
  const browser = { suites: [{ title: 'responsive-layout.spec.js', specs: [], suites: [{ title: '320px 화면', specs: [{ file: 'responsive-layout.spec.js', line: 87, title: '카드 간격', tests: [
    { projectName: 'production', status: 'expected', results: [{ status: 'passed', errors: [] }] },
    { projectName: 'development', status: 'unexpected', results: [{ status: 'failed', errors: [{ message: '\u001b[31mError: 요소 사이 y 간격\u001b[39m\n\nExpected: >= 7' }] }] },
  ] }], suites: [] }] }] };
  expect(failedTests(unit, browser, '/repo')).toEqual([
    { kind: 'unit', location: 'tests/unit/Detail.spec.js', title: '마감 배지를 보여준다', message: 'AssertionError: expected false to be true' },
    { kind: 'browser', location: 'tests/e2e/responsive-layout.spec.js:87 [development]', title: '320px 화면 › 카드 간격', message: 'Error: 요소 사이 y 간격' },
  ]);
  expect(failedTests(null, null, '/repo')).toEqual([]);
});

test('실패 테스트 표는 셀 안의 파이프와 줄바꿈이 표를 깨지 않게 하고 최대 개수를 넘으면 생략을 알린다', () => {
  const failures = Array.from({ length: 22 }, (_, index) => ({ kind: 'browser', location: `a.spec.js:${index}`, title: `제목 | ${index}`, message: '첫 줄\n둘째 줄' }));
  const markdown = renderVerifySummary({ success: false, steps: passedSteps.slice(0, 5).concat({ name: 'browser', exitCode: 1, durationMs: 1000 }) }, failures);
  expect(markdown).toContain('### 실패한 테스트 (22개)');
  expect(markdown).toContain('| browser | `a.spec.js:0` | 제목 \\| 0 | 첫 줄 둘째 줄 |');
  expect(markdown).not.toContain('a.spec.js:20');
  expect(markdown).toContain('외 2개는 `.verification/` 증거의 unit.json·e2e.json에서 확인하세요.');
});

test('실패 단계 주석은 GitHub 명령 형식에 맞춰 특수 문자를 escape한다', () => {
  expect(stepAnnotation('unit', 'unit failed: 100%\nexit 1')).toBe('::error title=verify unit 단계 실패::unit failed: 100%25%0Aexit 1');
});

// Both variables are set explicitly: GitHub Actions always exports GITHUB_ACTIONS=true, so a test that only
// clears CI would still see a CI config there.
async function reporterNames(env) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  const { default: config } = await import('../../playwright.config.js');
  return config.reporter.map(([name]) => name);
}
test('CI에서만 Playwright가 실패 테스트를 GitHub 주석으로 남기는 리포터를 쓴다', async () => {
  expect(await reporterNames({ CI: 'true', GITHUB_ACTIONS: '' })).toContain('github');
  expect(await reporterNames({ CI: '', GITHUB_ACTIONS: 'true' })).toContain('github');
  const local = await reporterNames({ CI: '', GITHUB_ACTIONS: '' });
  expect(local).not.toContain('github');
  expect(local).toEqual(expect.arrayContaining(['list', 'json', 'html']));
});
