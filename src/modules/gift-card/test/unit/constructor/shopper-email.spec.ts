import Vue from 'vue';
import {
  mockCommit,
  mockDispatch,
  mockEvents,
  mockGetters,
  chooseDelivery,
  flush,
  pressBar,
  profileCases,
  renderProductPage,
  resetPageState
} from './constructor-fixtures';

const SET_EMAIL = 'persistedCustomerData/setEmail';
const buyerField = (wrapper: any) => wrapper.find('#constructor-buyer-email').element as HTMLInputElement;
const submit = async (wrapper: any) => {
  await wrapper.find('[data-submit]').trigger('click');
  await flush();
};

describe.each(profileCases)('Gift card constructor page: shopper email: %s', (_name, profile) => {
  beforeEach(resetPageState);

  it('fills an empty Your email with the remembered address on Delivery, editable and kept across steps and destinations', async () => {
    mockGetters['persistedCustomerData/email'] = 'known@example.com';
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    expect(buyerField(wrapper).value).toBe('known@example.com');
    await wrapper.find('#constructor-buyer-email').setValue('typed@example.com');
    await chooseDelivery(wrapper, 'direct');
    expect(wrapper.find('#constructor-email').exists()).toBe(true);
    expect((wrapper.find('#constructor-email').element as HTMLInputElement).value).toBe('');
    await chooseDelivery(wrapper, 'self');
    expect(buyerField(wrapper).value).toBe('typed@example.com');
    expect(mockCommit).not.toHaveBeenCalled();
    wrapper.destroy();
  });

  it('leaves Your email empty when no address is known', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    expect(buyerField(wrapper).value).toBe('');
    wrapper.destroy();
  });

  it('replaces a guest address with the account email on sign-in and clears an untouched prefill on sign-out', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('guest@example.com');
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/email'] = 'account@example.com';
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    expect(buyerField(wrapper).value).toBe('account@example.com');
    mockGetters['user/isLoggedIn'] = false;
    mockGetters['persistedCustomerData/email'] = '';
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect(buyerField(wrapper).value).toBe('');
    wrapper.destroy();
  });

  it('keeps an address the buyer typed when signing out', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/email'] = 'account@example.com';
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('other@example.com');
    mockGetters['user/isLoggedIn'] = false;
    mockGetters['persistedCustomerData/email'] = '';
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect(buyerField(wrapper).value).toBe('other@example.com');
    wrapper.destroy();
  });

  it('remembers the submitted address once the cart accepts a card sent to the buyer', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await submit(wrapper);
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    expect(mockCommit).toHaveBeenCalledTimes(1);
    expect(mockCommit).toHaveBeenCalledWith(SET_EMAIL, 'buyer@example.com');
    wrapper.destroy();
  });

  it('does not remember an address for a card sent to the recipient, even with an edited buyer draft', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await chooseDelivery(wrapper, 'direct');
    await wrapper.find('#constructor-email').setValue('recipient@example.com');
    await submit(wrapper);
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    expect(mockCommit).not.toHaveBeenCalled();
    wrapper.destroy();
  });

  it('does not remember an address that is invalid or that the cart rejects', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('invalid');
    await submit(wrapper);
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    mockDispatch.mockImplementation((name: string) =>
      Promise.resolve(name === 'cart/addItem' ? { clientNotifications: [{ type: 'error', message: 'Out of stock' }] } : {})
    );
    await submit(wrapper);
    mockDispatch.mockImplementation((name: string) =>
      name === 'cart/addItem' ? Promise.reject(new Error('failed')) : Promise.resolve({})
    );
    await submit(wrapper);
    expect(mockCommit).not.toHaveBeenCalled();
    wrapper.destroy();
  });
});
