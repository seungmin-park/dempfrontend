import { test, expect } from './fixtures';

const notice = id => ({ id, title: `첫 화면 공고 ${id}`, company: `회사 ${id}`, announcementType: 'EMP', publicationStatus: 'PUBLISHED', position: 'BACKEND', hits: 3, deadLineDate: '2099-12-31T18:00:00', language: ['JAVA'] });

async function fixture(page, { login = false } = {}) {
  if (login) await page.addInitScript(() => localStorage.setItem('vuex', JSON.stringify({ Login: { username: 'member', token: 'shell-fixture', roles: [] } })));
  await page.route('/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/announce') return route.fulfill({ json: { number: 0, last: true, content: [1, 2, 3, 4].map(notice) } });
    if (path === '/api/announce/detail/1') return route.fulfill({ json: { ...notice(1), company: { name: '회사 1' }, startedDate: '2026-09-01T09:00:00', content: '<p>본문</p>'.repeat(40), accessUrl: 'https://example.test/original' } });
    if (path === '/api/announce/scroll') return route.fulfill({ json: [] });
    if (path === '/api/member/me/bookmarks/status') return route.fulfill({ json: { savedIds: [] } });
    if (path === '/api/question/hashtags') return route.fulfill({ json: [] });
    if (path === '/api/question') return route.fulfill({ json: { content: [], number: 0, last: true } });
    if (path === '/api/admin/me') return route.fulfill({ status: 403, json: {} });
    return route.fulfill({ status: 404, json: {} });
  });
}
const menu = page => page.getByRole('navigation', { name: '주요 메뉴' });
const rect = locator => locator.evaluate(element => { const { top, bottom, left, right, width, height } = element.getBoundingClientRect(); return { top, bottom, left, right, width, height }; });

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`${width}px: 스크롤하지 않아도 검색창과 첫 공고의 제목이 보인다`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await fixture(page); await page.goto('/');
    await expect(page.locator('.notice-title').first()).toBeVisible();
    const dock = width < 760 ? (await rect(menu(page))).top : height;
    expect((await rect(page.getByLabel('공고 검색어'))).bottom).toBeLessThanOrEqual(dock);
    expect((await rect(page.locator('.notice-title').first())).bottom).toBeLessThanOrEqual(dock);
  });
}

for (const width of [320, 390]) {
  test(`${width}px: 주요 메뉴는 화면 아래에 남고 상단 바는 한 줄이다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 }); await fixture(page, { login: true }); await page.goto('/');
    await expect(page.locator('.notice-title')).toHaveCount(4);
    expect((await rect(page.locator('.header-inner'))).height).toBeLessThanOrEqual(64);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    const bar = await rect(menu(page));
    expect(bar.top).toBeGreaterThan(844 - 110); expect(bar.bottom).toBeLessThanOrEqual(844);
    const links = menu(page).getByRole('link');
    await expect(links).toHaveText(['공고', '면접 질문', '관심 공고']);
    for (const link of await links.all()) {
      const box = await rect(link);
      expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.left).toBeGreaterThanOrEqual(0); expect(box.right).toBeLessThanOrEqual(width);
    }
    const footer = await rect(page.locator('.site-footer strong'));
    expect(footer.bottom, '페이지 끝의 내용이 메뉴에 가려지지 않는다').toBeLessThanOrEqual(bar.top);
  });
}

test('모바일 상세의 지원 버튼은 하단 메뉴에 가려지지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await fixture(page, { login: true }); await page.goto('/detail/1');
  const apply = page.getByRole('link', { name: '지원하기', exact: true });
  await expect(apply).toBeVisible();
  expect((await rect(apply)).bottom).toBeLessThanOrEqual((await rect(menu(page))).top);
  expect((await rect(page.locator('.apply-bar'))).height, '고정 영역은 본문을 읽을 공간을 남긴다').toBeLessThanOrEqual(110);
});

test('데스크톱 메뉴는 상단 바에 고정되고 상세와 질문에서도 현재 위치를 알려 준다', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await fixture(page, { login: true });
  await page.goto('/detail/1');
  await expect(page.getByRole('heading', { name: '첫 화면 공고 1' })).toBeVisible();
  await expect(menu(page).getByRole('link', { name: '공고', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  expect((await rect(menu(page))).top).toBeLessThanOrEqual(64);
  await menu(page).getByRole('link', { name: '면접 질문' }).click();
  await expect(menu(page).locator('[aria-current=page]')).toHaveText('면접 질문');
});

test('비로그인 상태에서 관심 공고 메뉴를 누르면 로그인 뒤 관심 공고로 돌아올 경로를 보존한다', async ({ page }) => {
  await fixture(page); await page.goto('/');
  await menu(page).getByRole('link', { name: '관심 공고' }).click();
  await expect(page).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('redirect') === '/mypage?tab=saved');
});

test('시스템이 다크 모드면 배경은 어둡고 제목은 밝게 표시한다', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' }); await fixture(page); await page.goto('/');
  const brightness = (locator, property) => locator.evaluate((element, name) => getComputedStyle(element)[name].match(/\d+/g).slice(0, 3).reduce((sum, value) => sum + Number(value), 0) / 3, property);
  await expect(page.locator('.notice-title').first()).toBeVisible();
  expect(await brightness(page.locator('html'), 'backgroundColor')).toBeLessThan(60);
  expect(await brightness(page.locator('.job-card').first(), 'backgroundColor')).toBeLessThan(80);
  expect(await brightness(page.locator('.notice-title').first(), 'color')).toBeGreaterThan(200);
});
