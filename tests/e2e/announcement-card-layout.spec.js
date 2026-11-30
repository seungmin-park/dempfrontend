import { test, expect } from './fixtures';

// 1x1 solid green PNG: a logo whose own background is not white.
const greenLogo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYPgPAAEDAQCM8VXFAAAAAElFTkSuQmCC', 'base64');

function card(id, overrides) {
  return { id, title: `카드 정렬 공고 ${id}`, company: `회사 ${id}`, announcementType: 'EMP', publicationStatus: 'PUBLISHED', position: 'BACKEND', hits: 0, deadLineDate: '2026-12-31T18:00:00', language: [], ...overrides };
}

async function cardFixture(page) {
  await page.route('/logo/green.png', route => route.fulfill({ body: greenLogo, contentType: 'image/png' }));
  await page.route('/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/announce') return route.fulfill({ json: { number: 0, last: true, content: [
      card(1, { language: ['PYTHON', 'HTML', 'NEXTJS', 'REACT', 'JAVASCRIPT', 'TYPESCRIPT', 'CSS', 'NODEJS'], image: '/logo/green.png' }),
      card(2, { language: [] }),
      card(3, { title: '짧은 제목' }),
    ] } });
    return route.fulfill({ status: 404, json: {} });
  });
}

test.describe('공고 카드 배치', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('같은 줄 카드의 조회·모집·마감 줄은 내용 길이와 관계없이 카드 하단에 맞춰진다', async ({ page }) => {
    await cardFixture(page); await page.goto('/');
    const facts = page.locator('.job-card-facts');
    await expect(facts).toHaveCount(3);
    const cards = await page.locator('.job-card').evaluateAll(elements => elements.map(element => {
      const cardBox = element.getBoundingClientRect();
      const factBox = element.querySelector('.job-card-facts').getBoundingClientRect();
      return { top: Math.round(cardBox.top), gapToCardBottom: Math.round(cardBox.bottom - factBox.bottom), factsBottom: Math.round(factBox.bottom) };
    }));
    expect(new Set(cards.map(item => item.top)).size, '세 카드가 한 줄에 놓여야 비교가 의미 있다').toBe(1);
    expect(new Set(cards.map(item => item.factsBottom)).size, '하단 정보 줄의 높이가 같아야 한다').toBe(1);
    expect(new Set(cards.map(item => item.gapToCardBottom)).size, '하단 정보 줄과 카드 끝 사이 여백이 같아야 한다').toBe(1);
  });

  test('배경색이 있는 로고도 흰 테두리 여백 없이 로고 칸을 가득 채운다', async ({ page }) => {
    await cardFixture(page); await page.goto('/');
    const image = page.locator('.job-card .item-image-box img');
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth)).toBe(1);
    const fill = await image.evaluate(element => {
      const box = element.parentElement.getBoundingClientRect();
      const style = getComputedStyle(element), rect = element.getBoundingClientRect();
      const left = rect.left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
      const right = rect.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth);
      const parent = getComputedStyle(element.parentElement);
      return { drawnWidth: Math.round(right - left), innerWidth: Math.round(box.width - parseFloat(parent.borderLeftWidth) - parseFloat(parent.borderRightWidth)) };
    });
    expect(fill.drawnWidth, '정사각 로고가 그려지는 폭은 로고 칸 내부 폭과 같아야 한다').toBe(fill.innerWidth);
  });
});
