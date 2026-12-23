import { test, expect } from './fixtures';

async function open(page, path = '/') {
  await page.route('/api/**', route => new URL(route.request().url()).pathname === '/api/announce'
    ? route.fulfill({ json: { number: 0, last: true, content: [{ id: 1, title: '테마 확인 공고', company: '회사', announcementType: 'EMP', position: 'BACKEND', language: ['JAVA'] }] } })
    : route.fulfill({ status: 404, json: {} }));
  await page.goto(path);
}
const isDark = page => page.evaluate(() => {
  const average = color => color.match(/\d+/g).slice(0, 3).reduce((sum, value) => sum + Number(value), 0) / 3;
  return average(getComputedStyle(document.documentElement).backgroundColor) < 128 && average(getComputedStyle(document.body).color) > 128;
});
const labels = { system: '시스템 설정', light: '라이트', dark: '다크' };
const themeSelect = page => page.getByRole('button', { name: /^화면 테마/ });
const expectTheme = (page, theme) => expect(themeSelect(page)).toHaveAccessibleName(`화면 테마: ${labels[theme]}`);
async function choose(page, theme) {
  await themeSelect(page).click();
  await page.getByRole('menuitemradio', { name: labels[theme] }).click();
}

for (const system of ['light', 'dark']) {
  const other = system === 'light' ? 'dark' : 'light';
  test(`시스템이 ${system}일 때 고른 ${other} 테마는 새로고침과 화면 이동 뒤에도 유지되고 시스템 설정으로 되돌릴 수 있다`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: system });
    await open(page);
    await expectTheme(page, 'system');
    await expect.poll(() => isDark(page)).toBe(system === 'dark');
    await choose(page, other);
    await expect.poll(() => isDark(page)).toBe(other === 'dark');
    for (const meta of await page.locator('meta[name=theme-color]').all()) await expect(meta).toHaveAttribute('content', other === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(242, 242, 247)');
    await page.reload();
    await expectTheme(page, other);
    await expect.poll(() => isDark(page)).toBe(other === 'dark');
    await page.goto('/login');
    await expect.poll(() => isDark(page)).toBe(other === 'dark');
    await choose(page, 'system');
    expect(await page.locator('meta[name=theme-color]').evaluateAll(items => items.map(item => item.content))).toEqual(['#f2f2f7', '#000000']);
    await expect.poll(() => isDark(page)).toBe(system === 'dark');
    await page.emulateMedia({ colorScheme: other });
    await expect.poll(() => isDark(page)).toBe(other === 'dark');
  });
}

test('저장한 테마는 앱 코드를 받기 전 첫 화면부터 적용된다', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('demp:theme', 'dark'));
  await page.route('**/*', route => route.request().resourceType() === 'script' && !route.request().url().includes('/@vite/') ? route.abort() : route.continue());
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
});

for (const width of [320, 390]) {
  test(`${width}px: 관리자 상단 바에서도 테마 선택은 한 줄 안에서 누를 수 있다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => localStorage.setItem('vuex', JSON.stringify({ Login: { username: 'admin', token: 'theme-fixture', roles: ['ROLE_ADMIN'] } })));
    await open(page);
    await page.route('/api/admin/me', route => route.fulfill({ json: { id: 1, username: 'admin' } }));
    await page.reload();
    await expect(page.locator('.header-account a[href="/admin"]')).toBeVisible();
    const box = await themeSelect(page).boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(40); expect(box.height).toBeGreaterThanOrEqual(44);
    expect((await page.locator('.header-inner').boundingBox()).height).toBeLessThanOrEqual(64);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const boxes = await page.locator('.brand, .header-account > *').evaluateAll(items => items.map(item => item.getBoundingClientRect()).map(({ left, right }) => ({ left, right })).sort((a, b) => a.left - b.left));
    boxes.slice(1).forEach((item, index) => expect(item.left, '상단 요소는 서로 겹치지 않는다').toBeGreaterThanOrEqual(boxes[index].right - 0.5));
    await themeSelect(page).click();
    const menu = await page.getByRole('menu', { name: '화면 테마' }).boundingBox();
    expect(menu.x, '펼친 메뉴는 화면 안에 있다').toBeGreaterThanOrEqual(8); expect(menu.x + menu.width).toBeLessThanOrEqual(width - 8);
    for (const option of await page.getByRole('menuitemradio').all()) expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
  });
}
