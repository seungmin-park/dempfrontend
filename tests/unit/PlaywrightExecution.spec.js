// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { afterEach, expect, test, vi } from 'vitest';
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
test('격리 포트의 새 production preview에서 브라우저를 실행한다', async () => {
  vi.stubEnv('DEMP_E2E_PORT', '5193');
  vi.stubEnv('DEMP_DEV_E2E_PORT', '5194');
  const { default: config } = await import('../../playwright.config.js');
  expect(config.use.baseURL).toBe('http://127.0.0.1:5193');
  expect(config.projects.map(project => project.name)).toEqual(['production', 'development']);
  expect(config.webServer[0].command).toBe('npm run preview -- --host 127.0.0.1 --port 5193 --strictPort');
  expect(config.webServer[1].command).toBe('npm run dev -- --host 127.0.0.1 --port 5194 --strictPort');
  expect(config.webServer.every(server => server.reuseExistingServer === false)).toBe(true);
});
test.each(['0', '65536', '5050;echo nope', 'NaN'])('잘못된 포트 %s는 실행 전에 거절한다', async port => {
  vi.stubEnv('DEMP_E2E_PORT', port);
  await expect(import('../../playwright.config.js')).rejects.toThrow('DEMP_E2E_PORT');
});
const argv = process.argv;
afterEach(() => { process.argv = argv; });
const loadConfig = async (...options) => {
  process.argv = ['node', 'playwright', 'test', ...options];
  return (await import('../../playwright.config.js')).default;
};
test('기본 실행은 창을 띄우지 않는다', async () => {
  expect((await loadConfig()).use.headless).toBe(true);
});
test.each(['--headed', '--debug', '--debug=cli', '--ui', '--ui-port=0'])('%s는 사용자의 허락 없이 실행 전에 거절한다', async option => {
  vi.stubEnv('DEMP_ALLOW_VISIBLE_BROWSER', '');
  await expect(loadConfig(option)).rejects.toThrow('DEMP_ALLOW_VISIBLE_BROWSER');
});
test('PWDEBUG로 창을 띄우는 실행도 거절한다', async () => {
  vi.stubEnv('DEMP_ALLOW_VISIBLE_BROWSER', '');
  vi.stubEnv('PWDEBUG', '1');
  await expect(loadConfig()).rejects.toThrow('DEMP_ALLOW_VISIBLE_BROWSER');
});
test('사용자가 허락한 실행만 창을 띄울 수 있다', async () => {
  vi.stubEnv('DEMP_ALLOW_VISIBLE_BROWSER', '1');
  await expect(loadConfig('--headed')).resolves.toBeDefined();
});
test('전체 검증은 창을 띄우는 옵션을 받지 않고 바로 끝난다', () => {
  const result = spawnSync(process.execPath, ['scripts/verify.mjs', '--headed'], { encoding: 'utf8' });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('verify takes no options');
  expect(result.stdout).not.toContain('VERIFY:');
});
