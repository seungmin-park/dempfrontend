import { mount } from '@vue/test-utils';
import ThemeSelect from '@/components/layout/ThemeSelect.vue';

afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); delete document.documentElement.dataset.theme; });

it('알 수 없는 저장 값은 시스템 설정으로 시작한다', () => {
  localStorage.setItem('demp:theme', 'sepia');
  expect(mount(ThemeSelect).get('select').element.value).toBe('system');
  expect(document.documentElement.dataset.theme).toBeUndefined();
});

it('브라우저가 저장을 거부해도 현재 화면의 테마는 바뀐다', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  const wrapper = mount(ThemeSelect);
  await wrapper.get('select').setValue('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
});
