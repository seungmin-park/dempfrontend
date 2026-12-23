import { test, expect } from './fixtures';

const posting = { id: 71, title: '통일성 확인 채용', company: '데모 컴퍼니', announcementType: 'EMP', publicationStatus: 'PUBLISHED', position: 'BACKEND', language: ['JAVA', 'SPRING'],
  recruitmentAudience: 'NEW', minCareer: 0, maxCareer: 0, employmentType: 'FULL_TIME', startedDate: '2026-09-01T09:00:00', deadLineDate: '2037-12-31T18:00:00', deadlineMode: 'FIXED', hits: 12 };
async function open(page, path) {
  await page.addInitScript(() => localStorage.setItem('vuex', JSON.stringify({ Login: { username: 'member', token: 'consistency-fixture', roles: ['ROLE_ADMIN'] } })));
  await page.route('/api/**', route => {
    const { pathname } = new URL(route.request().url());
    const page0 = content => ({ content, number: 0, last: true, hasNext: false });
    const bodies = {
      '/api/admin/me': { id: 1, username: 'member' }, '/api/admin/announcements': page0([posting]), '/api/announce': page0([posting]),
      '/api/announce/scroll': [{ ...posting, company: { name: posting.company } }],
      '/api/announce/detail/71': { ...posting, type: 'EMP', company: { name: posting.company }, content: '<p>본문</p>', accessUrl: 'https://example.test/a' },
      '/api/member/me': { id: 1, username: 'member', nickname: '멤버', admin: true }, '/api/member/me/bookmarks/status': { savedIds: [71] },
      '/api/member/me/bookmarks': page0([{ announcementId: 71, available: true, savedAt: '2026-10-15T12:00:00', announcement: posting }]),
      '/api/question': page0([{ id: 1, title: '질문', hits: 1, recommend: 1 }]), '/api/question/hashtags': ['JAVA'],
      '/api/question/detail/1': { id: 1, title: '질문', username: 'writer', content: '<p>본문</p>', hashtags: [], hits: 1, recommend: 0, dislike: 0 },
      '/api/answer/1': { content: [], nextCursor: null, hasNext: false },
    };
    return bodies[pathname] ? route.fulfill({ json: bodies[pathname] }) : route.fulfill({ status: 404, json: {} });
  });
  await page.goto(path);
}
const look = (locator, properties) => locator.evaluate((element, names) => {
  const style = getComputedStyle(element);
  return Object.fromEntries(names.map(name => [name, name === 'height' ? Math.round(element.getBoundingClientRect().height) : style[name]]));
}, properties);
const surface = ['height', 'borderRadius', 'backgroundColor', 'color', 'fontSize'];

for (const colorScheme of ['light', 'dark']) {
  test(`${colorScheme}: 공고·질문·운영 화면의 검색창과 검색 버튼은 같은 모양이다`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const looks = [];
    for (const [path, label] of [['/', '공고 검색어'], ['/question', '질문 검색어'], ['/admin/announcements', '제목·작성자 검색']]) {
      await open(page, path);
      const input = page.getByLabel(label, { exact: true });
      await expect(input).toBeVisible();
      looks.push({ input: await look(input, [...surface, 'paddingLeft']), button: await look(page.locator('main').getByRole('button', { name: '검색', exact: true }), surface) });
    }
    expect(looks[1]).toEqual(looks[0]);
    expect(looks[2]).toEqual(looks[0]);
  });

  test(`${colorScheme}: 화면 안의 선택 탭은 선택한 항목을 같은 모양으로 보여준다`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const looks = [];
    for (const [path, tabs, selected] of [
      ['/', page.getByRole('group', { name: '공고 종류' }), page.locator('label').filter({ hasText: /^전체$/ })],
      ['/question', page.getByRole('navigation', { name: '질문 정렬' }), page.getByRole('link', { name: '전체 질문' })],
      ['/mypage?tab=saved', page.getByRole('navigation', { name: '마이페이지 메뉴' }), page.getByRole('navigation', { name: '마이페이지 메뉴' }).getByRole('link', { name: '관심 공고' })],
      ['/admin/announcements', page.getByRole('navigation', { name: '관리자 메뉴' }), page.getByRole('link', { name: '공고·부트캠프', exact: true })],
    ]) {
      await open(page, path);
      await expect(selected).toBeVisible();
      looks.push({ tabs: await look(tabs, ['height', 'borderRadius', 'backgroundColor']), selected: await look(selected, [...surface, 'boxShadow', 'fontWeight']) });
    }
    for (const other of looks.slice(1)) expect(other).toEqual(looks[0]);
  });

  test(`${colorScheme}: 카드 안에 놓인 영역은 페이지 배경색으로 뚫려 보이지 않는다`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await open(page, '/detail/71');
    const report = page.locator('.announcement-report');
    await expect(report).toBeVisible();
    expect((await look(report, ['backgroundColor'])).backgroundColor).not.toBe(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor));
  });
}

for (const colorScheme of ['light', 'dark']) {
  test(`${colorScheme}: 필터·해시태그·테마의 펼친 목록은 같은 모양이다`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const box = ['backgroundColor', 'borderRadius', 'borderTopColor', 'boxShadow', 'paddingTop'], row = ['height', 'borderRadius', 'fontSize', 'backgroundColor', 'color', 'paddingLeft'];
    const shape = async (list, selected) => { await page.mouse.move(0, 800); return { box: await look(list, box), selected: await look(selected, row) }; };
    await open(page, '/');
    await page.getByRole('button', { name: '모집 상태', exact: true }).click();
    const filter = await shape(page.locator('#status-filter-panel'), page.locator('#status-filter-panel label').filter({ has: page.locator(':checked') }));
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^화면 테마/ }).click();
    const theme = await shape(page.getByRole('menu', { name: '화면 테마' }), page.getByRole('menuitemradio', { checked: true }));
    await open(page, '/question?hashtags=JAVA');
    await page.getByRole('button', { name: '해시태그', exact: true }).click();
    await expect(page.getByRole('checkbox', { name: 'JAVA' })).toBeChecked();
    const hashtags = await shape(page.locator('.question-control > div'), page.locator('.question-control label').filter({ hasText: 'JAVA' }));
    expect(theme).toEqual(filter);
    expect(hashtags).toEqual(filter);
  });

  test(`${colorScheme}: 펼친 필터 안의 검색 칸은 목록 배경과 구분된다`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const level = locator => locator.evaluate(element => Number(getComputedStyle(element).backgroundColor.match(/\d+/)[0]));
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, '/');
      if (width === 390) await page.getByRole('button', { name: '필터 열기' }).click();
      await page.getByRole('button', { name: '기술 스택', exact: true }).click();
      const difference = Math.abs(await level(page.getByLabel('기술 스택 검색')) - await level(page.locator('.filter-popover')));
      expect(difference, `${width}px`).toBeGreaterThanOrEqual(12);
    }
  });
}

test('이전 화면으로 가는 링크는 모든 하위 화면에서 본문 왼쪽 위에 같은 모양으로 있다', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const looks = [];
    for (const path of ['/detail/71', '/questions/1', '/questions/new', '/compare?ids=71,72', '/admin/announcements/new']) {
      await open(page, path);
      const back = page.locator('main').getByText(/돌아가기$/).first();
      await expect(back).toBeVisible();
      await expect(back.locator('svg[data-icon="arrowLeft"]')).toHaveCount(1);
      const heading = page.locator('main').getByRole('heading').last();
      await expect(heading).toBeVisible();
      looks.push(await look(back, ['height', 'color', 'fontSize', 'fontWeight', 'backgroundColor']));
      const boxes = await page.evaluate(() => [...document.querySelectorAll('main .back-link, main .page')].map(element => ({ page: element.matches('.page'), left: element.getBoundingClientRect().left })));
      expect(boxes.find(box => !box.page).left, `${width}px ${path} 왼쪽 정렬`).toBeCloseTo(boxes.find(box => box.page).left, 0);
    }
    for (const other of looks.slice(1)) expect(other).toEqual(looks[0]);
  }
});

test('관심 공고는 홈의 공고 카드와 같은 회사·제목·모집 구분·마감 모양으로 보인다', async ({ page }) => {
  const parts = ['.item-image-box', '.job-company', '.notice-title', '.audience-badge', '.job-deadline'];
  const looks = [];
  for (const path of ['/', '/mypage?tab=saved']) {
    await open(page, path);
    await expect(page.locator('.notice-title')).toHaveText(posting.title);
    const card = {};
    for (const part of parts) card[part] = { text: await page.locator(part).first().innerText(), ...await look(page.locator(part).first(), ['borderRadius', 'backgroundColor', 'color', 'fontSize', 'fontWeight']) };
    looks.push(card);
  }
  expect(looks[1]).toEqual(looks[0]);
});

test('공고를 등록·수정하는 동안에도 운영 메뉴는 공고·부트캠프를 현재 위치로 표시한다', async ({ page }) => {
  await open(page, '/admin/announcements/new');
  const menu = page.getByRole('navigation', { name: '관리자 메뉴' });
  await expect(menu.locator('[aria-current="page"]')).toHaveText('공고·부트캠프');
});
