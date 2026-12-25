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

  it('fills an empty Your email with the remembered address on Delivery and keeps the recipient field empty', async () => {
    mockGetters['persistedCustomerData/email'] = 'known@example.com';
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    expect(buyerField(wrapper).value).toBe('known@example.com');
    await wrapper.find('#constructor-buyer-email').setValue('typed@example.com');
    await chooseDelivery(wrapper, 'direct');
    expect(wrapper.find('#constructor-email').exists()).toBe(true);
    expect((wrapper.find('#constructor-email').element as HTMLInputElement).value).toBe('');
    expect(mockCommit).not.toHaveBeenCalled();
    wrapper.destroy();
  });

  const signIn = async (accountEmail: string) => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/email'] = accountEmail;
    await Vue.nextTick();
  };
  const signOut = async () => {
    mockGetters['user/isLoggedIn'] = false;
    mockGetters['persistedCustomerData/email'] = '';
    await Vue.nextTick();
  };

  it('follows the account state itself, including a sign-in or sign-out synchronized from another tab', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('guest@example.com');
    await signIn('account@example.com');
    expect(buyerField(wrapper).value).toBe('account@example.com');
    await signIn('other-account@example.com');
    expect(buyerField(wrapper).value).toBe('other-account@example.com');
    await signOut();
    expect(buyerField(wrapper).value).toBe('');
    wrapper.destroy();
  });

  it('keeps an address the buyer typed when signing out', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/email'] = 'account@example.com';
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await wrapper.find('#constructor-buyer-email').setValue('other@example.com');
    await signOut();
    expect(buyerField(wrapper).value).toBe('other@example.com');
    wrapper.destroy();
  });

  it('does not change the field when the session finishes starting late', async () => {
    mockGetters['persistedCustomerData/email'] = 'known@example.com';
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    mockEvents['session-after-started']();
    await Vue.nextTick();
    expect(buyerField(wrapper).value).toBe('known@example.com');
    wrapper.destroy();

    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/email'] = 'account@example.com';
    const signedIn = await renderProductPage(profile);
    await pressBar(signedIn);
    await signedIn.find('#constructor-buyer-email').setValue('edited@example.com');
    mockEvents['session-after-started']();
    await Vue.nextTick();
    expect(buyerField(signedIn).value).toBe('edited@example.com');
    signedIn.destroy();
  });

  it('fills an empty field on Delivery when the session finishes starting', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    expect(buyerField(wrapper).value).toBe('');
    mockGetters['persistedCustomerData/email'] = 'known@example.com';
    mockEvents['session-after-started']();
    await Vue.nextTick();
    expect(buyerField(wrapper).value).toBe('known@example.com');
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

  describe('while the cart request is pending', () => {
    const pendingAdd = () => {
      let accept: (value: object) => void = () => undefined;
      mockDispatch.mockImplementation((name: string) =>
        name === 'cart/addItem' ? new Promise(resolve => { accept = resolve; }) : Promise.resolve({}));
      return () => accept({ savedItem: {} });
    };
    const addedEmail = () => mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem')[1].productToAdd
      .product_option.extension_attributes;

    it('remembers the submitted address, not a later edit, and sends the same one to the cart', async () => {
      const wrapper = await renderProductPage(profile);
      await pressBar(wrapper);
      await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
      const accept = pendingAdd();
      await submit(wrapper);
      await wrapper.find('#constructor-buyer-email').setValue('later@example.com');
      accept();
      await flush();
      expect(addedEmail().am_giftcard_options.am_giftcard_recipient_email).toBe('buyer@example.com');
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockCommit).toHaveBeenCalledWith(SET_EMAIL, 'buyer@example.com');
      wrapper.destroy();
    });

    it('remembers a buyer add even if the destination is switched to the recipient meanwhile', async () => {
      const wrapper = await renderProductPage(profile);
      await pressBar(wrapper);
      await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
      const accept = pendingAdd();
      await submit(wrapper);
      await chooseDelivery(wrapper, 'direct');
      accept();
      await flush();
      expect(mockCommit).toHaveBeenCalledWith(SET_EMAIL, 'buyer@example.com');
      wrapper.destroy();
    });

    it('does not remember the buyer draft when a recipient add is switched back to the buyer meanwhile', async () => {
      const wrapper = await renderProductPage(profile);
      await pressBar(wrapper);
      await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
      await chooseDelivery(wrapper, 'direct');
      await wrapper.find('#constructor-email').setValue('recipient@example.com');
      const accept = pendingAdd();
      await submit(wrapper);
      await chooseDelivery(wrapper, 'self');
      accept();
      await flush();
      expect(addedEmail().budsies_gift_card_builder_choices.email_to).toBe('recipient');
      expect(mockCommit).not.toHaveBeenCalled();
      wrapper.destroy();
    });

    it('does not bring back the remembered address when the page is left and the buyer signs out before the add resolves', async () => {
      mockGetters['user/isLoggedIn'] = true;
      mockGetters['persistedCustomerData/email'] = 'account@example.com';
      const wrapper = await renderProductPage(profile);
      await pressBar(wrapper);
      const accept = pendingAdd();
      await submit(wrapper);
      wrapper.destroy();
      mockGetters['user/isLoggedIn'] = false;
      mockGetters['persistedCustomerData/email'] = '';
      await Vue.nextTick();
      accept();
      await flush();
      expect(mockCommit).not.toHaveBeenCalled();
    });

    it('does not bring back the remembered address when the buyer signs out meanwhile', async () => {
      mockGetters['user/isLoggedIn'] = true;
      mockGetters['persistedCustomerData/email'] = 'account@example.com';
      const wrapper = await renderProductPage(profile);
      await pressBar(wrapper);
      const accept = pendingAdd();
      await submit(wrapper);
      mockGetters['user/isLoggedIn'] = false;
      mockGetters['persistedCustomerData/email'] = '';
      await Vue.nextTick();
      accept();
      await flush();
      expect(mockCommit).not.toHaveBeenCalled();
      wrapper.destroy();
    });
  });
});
