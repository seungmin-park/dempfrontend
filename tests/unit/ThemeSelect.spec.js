import { mount } from '@vue/test-utils';
import ThemeSelect from '@/components/layout/ThemeSelect.vue';

let wrapper;
afterEach(() => { wrapper?.unmount(); vi.restoreAllMocks(); localStorage.clear(); delete document.documentElement.dataset.theme; });
const open = async () => { wrapper = mount(ThemeSelect, { attachTo: document.body }); await wrapper.get('button').trigger('click'); return wrapper; };
const options = () => wrapper.findAll('[role="menuitemradio"]');
const checked = () => options().filter(option => option.attributes('aria-checked') === 'true').map(option => option.text());
const focused = () => document.activeElement.textContent.trim();

it('알 수 없는 저장 값은 시스템 설정으로 시작한다', async () => {
  localStorage.setItem('demp:theme', 'sepia');
  await open();
  expect(checked()).toEqual(['시스템 설정']);
  expect(document.documentElement.dataset.theme).toBeUndefined();
});

it('브라우저가 저장을 거부해도 현재 화면의 테마는 바뀐다', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  await open();
  await options()[2].trigger('click');
  expect(document.documentElement.dataset.theme).toBe('dark');
});

it('메뉴를 열면 현재 선택으로 이동하고 고르면 닫힌 뒤 버튼이 새 선택을 알려준다', async () => {
  localStorage.setItem('demp:theme', 'light');
  await open();
  expect(options().map(option => option.text())).toEqual(['시스템 설정', '라이트', '다크']);
  expect(wrapper.get('button').attributes()).toMatchObject({ 'aria-expanded': 'true', 'aria-label': '화면 테마: 라이트' });
  expect(focused()).toBe('라이트');
  await options()[2].trigger('click');
  expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  expect(wrapper.get('button').attributes()).toMatchObject({ 'aria-expanded': 'false', 'aria-label': '화면 테마: 다크' });
  expect(document.activeElement).toBe(wrapper.get('button').element);
});

it('키보드로 항목을 돌고 Escape로 선택을 바꾸지 않고 닫는다', async () => {
  await open();
  const press = key => wrapper.get('[role="menu"]').trigger('keydown', { key });
  await press('ArrowUp'); expect(focused()).toBe('다크');
  await press('ArrowDown'); expect(focused()).toBe('시스템 설정');
  await press('End'); expect(focused()).toBe('다크');
  await press('Home'); expect(focused()).toBe('시스템 설정');
  await press('Escape');
  expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  expect(document.activeElement).toBe(wrapper.get('button').element);
  expect(localStorage.getItem('demp:theme')).toBeNull();
});

it('버튼에서 아래 화살표를 누르면 메뉴를 열고 현재 선택으로 이동한다', async () => {
  localStorage.setItem('demp:theme', 'dark');
  wrapper = mount(ThemeSelect, { attachTo: document.body });
  await wrapper.get('button').trigger('keydown', { key: 'ArrowDown' });
  await wrapper.vm.$nextTick();
  expect(wrapper.get('button').attributes('aria-expanded')).toBe('true');
  expect(focused()).toBe('다크');
});

it('메뉴 밖을 누르거나 포커스가 나가면 닫힌다', async () => {
  await open();
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  await wrapper.vm.$nextTick();
  expect(wrapper.find('[role="menu"]').exists()).toBe(false);
  await wrapper.get('button').trigger('click');
  await wrapper.get('[role="menu"]').trigger('focusout', { relatedTarget: document.body });
  expect(wrapper.find('[role="menu"]').exists()).toBe(false);
});

it('메뉴를 연 채 버튼으로 포커스가 돌아와도 Escape로 닫힌다', async () => {
  await open();
  wrapper.get('button').element.focus();
  await wrapper.get('button').trigger('keydown', { key: 'Escape' });
  expect(wrapper.find('[role="menu"]').exists()).toBe(false);
});
