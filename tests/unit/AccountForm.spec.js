import { mount, flushPromises } from '@vue/test-utils';
import axios from 'axios';
import AccountForm from '@/components/AccountForm.vue';
vi.mock('axios');
beforeEach(() => vi.clearAllMocks());

async function fillRegistration(password) {
  axios.get.mockResolvedValue({ data: true });
  axios.post.mockResolvedValue({ data: { id: 1, username: 'member' } });
  const push = vi.fn();
  const wrapper = mount(AccountForm, { global: { stubs: { RouterLink: true }, mocks: {
    $route: { query: {} }, $store: { state: { Login: { token: '' } } }, $router: { push },
  } } });
  await wrapper.get('#username').setValue('member');
  await wrapper.get('button[type="button"]').trigger('click');
  await flushPromises();
  await wrapper.get('#password').setValue(password);
  await wrapper.get('#checkedPassword').setValue(password);
  await wrapper.get('form').trigger('submit');
  await flushPromises();
  return { wrapper, push };
}

it.each(['a'.repeat(73), '가'.repeat(25)])('가입 비밀번호의 바이트 제한을 안내하고 초과 입력은 전송하지 않는다 (%s)', async password => {
  const { wrapper } = await fillRegistration(password);
  await vi.waitFor(() => expect(wrapper.text()).toContain('비밀번호가 너무 깁니다'));
  expect(axios.post).not.toHaveBeenCalled();
});

it('72바이트 경계의 비밀번호는 잘라내지 않고 그대로 가입 요청한다', async () => {
  const password = '가'.repeat(24);
  const { push } = await fillRegistration(password);
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/login'));
  expect(axios.post.mock.calls[0][1].get('password')).toBe(password);
});

it.each(['', '   '])('아이디가 비어 있으면(%j) 중복 검사 대신 입력을 안내하고 아이디 칸으로 이동한다', async username => {
  axios.get.mockResolvedValue({ data: false });
  const wrapper = mount(AccountForm, { attachTo: document.body, global: { stubs: { RouterLink: true }, mocks: {
    $route: { query: {} }, $store: { state: { Login: { token: '' } } }, $router: { push: vi.fn() },
  } } });
  await wrapper.get('#username').setValue(username);
  await wrapper.get('button[type="button"]').trigger('click');
  await flushPromises();
  expect(wrapper.get('.form-error').text()).toBe('아이디를 입력한 뒤 중복 검사를 진행해 주세요.');
  expect(axios.get).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(wrapper.get('#username').element);
  wrapper.unmount();
});
