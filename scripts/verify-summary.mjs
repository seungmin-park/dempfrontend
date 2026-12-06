/**
 * Turns verify results into what a reader of a CI run needs first: which step failed, how long each took,
 * and which tests failed with their first error line. It only formats; verify.mjs still owns pass/fail.
 */
import { relative } from 'node:path';

export const VERIFY_STEPS = ['contracts', 'types', 'unit', 'lint', 'build', 'browser'];
const MAX_FAILURES = 20;
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

function firstLine(message = '') {
  return message.replace(ANSI, '').split('\n').map(line => line.trim()).find(Boolean) ?? '';
}

function cell(text) {
  return String(text).replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');
}

function seconds(durationMs) {
  return `${(durationMs / 1000).toFixed(1)}s`;
}

/** Failed tests from the Vitest and Playwright JSON reports; a missing report contributes nothing. */
export function failedTests(unitReport, browserReport, root) {
  const failures = [];
  for (const file of unitReport?.testResults ?? []) {
    for (const assertion of file.assertionResults ?? []) {
      if (assertion.status !== 'failed') continue;
      failures.push({ kind: 'unit', location: relative(root, file.name), title: assertion.fullName, message: firstLine(assertion.failureMessages?.[0]) });
    }
  }
  const visit = (suite, titles) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        if (test.status !== 'unexpected' && test.status !== 'flaky') continue;
        const error = test.results?.flatMap(result => result.errors ?? [])[0];
        failures.push({ kind: 'browser', location: `tests/e2e/${spec.file}:${spec.line} [${test.projectName}]`, title: [...titles, spec.title].join(' › '), message: firstLine(error?.message) });
      }
    }
    for (const child of suite.suites ?? []) visit(child, [...titles, child.title]);
  };
  for (const suite of browserReport?.suites ?? []) visit(suite, []);
  return failures;
}

export function renderVerifySummary(summary, failures) {
  const steps = new Map(summary.steps.map(step => [step.name, step]));
  const failedStep = summary.steps.find(step => step.exitCode !== 0);
  const status = summary.success ? '통과' : `실패 (${failedStep ? `${failedStep.name} 단계` : '결과 계약 검사'})`;
  const lines = [`## DEMP frontend verify: ${status}`, '', '| 단계 | 결과 | 시간 |', '| --- | --- | --- |'];
  for (const name of VERIFY_STEPS) {
    const step = steps.get(name);
    if (!step) lines.push(`| ${name} | 실행 안 함 | - |`);
    else lines.push(`| ${name} | ${step.exitCode === 0 ? '통과' : `실패 (exit ${step.exitCode})`} | ${seconds(step.durationMs)} |`);
  }
  lines.push('');
  if (summary.success) lines.push(`unit ${summary.unit.passed}개 · browser ${summary.browser.passed}개 통과 · build \`${summary.build.sha256}\``);
  else if (summary.error) lines.push(`원인: ${cell(summary.error)}`);
  if (failures.length) {
    lines.push('', `### 실패한 테스트 (${failures.length}개)`, '', '| 종류 | 위치 | 테스트 | 첫 오류 |', '| --- | --- | --- | --- |');
    for (const failure of failures.slice(0, MAX_FAILURES)) {
      lines.push(`| ${failure.kind} | \`${cell(failure.location)}\` | ${cell(failure.title)} | ${cell(failure.message)} |`);
    }
    if (failures.length > MAX_FAILURES) lines.push('', `외 ${failures.length - MAX_FAILURES}개는 \`.verification/\` 증거의 unit.json·e2e.json에서 확인하세요.`);
  }
  return `${lines.join('\n')}\n`;
}

/** A GitHub workflow command; %, CR and LF must be escaped or the message is cut. */
export function stepAnnotation(name, message) {
  const escaped = String(message).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  return `::error title=verify ${name} 단계 실패::${escaped}`;
}
