import { mount } from '@vue/test-utils';
import DiscoveryPage from '@/views/announcement/AnnouncementList.vue';

function page() {
  return mount(DiscoveryPage, { global: { stubs: {
    AnnouncementHeader: { template: '<div data-test="live-filters">실제 검색 조건</div>' },
    AnnouncementList: { template: '<div data-test="live-list">실제 공고 목록</div>' },
    RouterLink: true,
  }, mocks: { $store: { state: { Login: { token: '', username: '' } } } } } });
}

test('첫 화면은 제목 다음에 실제 검색과 목록을 두고 이용 안내는 그 뒤에 표시한다', () => {
  const wrapper = page();
  expect(wrapper.get('h1').text()).toBe('다음 커리어의 시작, 내 조건에 맞게.');
  expect(wrapper.findAll('[data-test="live-filters"]')).toHaveLength(1);
  expect(wrapper.findAll('[data-test="live-list"]')).toHaveLength(1);
  const order = wrapper.findAll('h1, [data-test="live-filters"], [data-test="live-list"], details').map(item => item.attributes('data-test') ?? item.element.tagName);
  expect(order.slice(0, 4)).toEqual(['H1', 'live-filters', 'live-list', 'DETAILS']);
});

test('이용 안내는 현재 인증·원본 지원 정책을 설명하고 실제 질문 경로를 제공한다', () => {
  const wrapper = page();
  expect(wrapper.text()).toContain('목록은 가입 없이');
  expect(wrapper.text()).toContain('상세 조회와 관심 공고 저장에는 로그인이 필요합니다');
  expect(wrapper.text()).toContain('원본 모집 페이지');
  expect(wrapper.findAll('details')).toHaveLength(6);
  expect(wrapper.find('router-link-stub[to="/question"]').exists()).toBe(true);
  expect(wrapper.text()).not.toContain('모노랩스');
});
