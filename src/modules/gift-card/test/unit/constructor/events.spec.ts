import {
  mockEvents,
  mockProducts,
  mockGetters,
  renderPage,
  renderProductPage,
  resetPageState,
  profileCases
} from './constructor-fixtures';
import Vue from 'vue';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';

describe.each(profileCases)('Gift card constructor page: events and sender prefill: %s', (_name, profile) => {
  beforeEach(resetPageState);

  it('reports the gift card product once, even when the buyer moves between steps', async () => {
    const emit = jest.mocked(EventBus.$emit).mockClear();
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('._back').trigger('click');
    expect(emit.mock.calls.filter(([event]) => event === 'product-page-show')).toEqual([
      ['product-page-show', mockProducts.am_gift_card]
    ]);
    wrapper.destroy();
  });

  it('waits for a late product and does not report it again on a catalog refresh', async () => {
    const emit = jest.mocked(EventBus.$emit).mockClear();
    mockGetters['product/getProductBySkuDictionary'] = {};
    const wrapper = await renderPage(profile);
    expect(emit).not.toHaveBeenCalled();
    mockGetters['product/getProductBySkuDictionary'] = mockProducts;
    await Vue.nextTick();
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card } };
    await Vue.nextTick();
    expect(emit.mock.calls).toEqual([['product-page-show', mockProducts.am_gift_card]]);
    wrapper.destroy();
  });

  it('reports the page as rendered once it is mounted, and once only across step changes', async () => {
    const emitPageRenderedEvent = require('src/modules/shared').emitPageRenderedEvent as jest.Mock;
    emitPageRenderedEvent.mockClear();
    const wrapper = await renderProductPage(profile);
    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(1);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('[data-edit]').trigger('click');
    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(1);
    wrapper.destroy();
  });

  it('updates sender on session and auth events and removes listeners on destroy', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage(profile);
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Sam Example');
    mockGetters['persistedCustomerData/firstName'] = 'Alex';
    mockEvents['session-after-started']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Alex Example');
    mockGetters['persistedCustomerData/firstName'] = 'Jamie';
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Jamie Example');
    mockGetters['user/isLoggedIn'] = false;
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('');
    wrapper.destroy();
    expect(Object.keys(mockEvents)).toHaveLength(0);
  });

  it('keeps a sender name the guest typed when the session starts afterwards', async () => {
    const wrapper = await renderPage(profile);
    await wrapper.find('#constructor-sender').setValue('Grandma');
    mockEvents['session-after-started']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Grandma');
    wrapper.destroy();
  });

  it('keeps an edited sender name on later session and auth events', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage(profile);
    await wrapper.find('#constructor-sender').setValue('Grandma Sam');
    mockGetters['persistedCustomerData/firstName'] = 'Alex';
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Grandma Sam');
    mockGetters['user/isLoggedIn'] = false;
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Grandma Sam');
    wrapper.destroy();
  });

  it('keeps a typed name equal to the account name after login and logout', async () => {
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage(profile);
    await wrapper.find('#constructor-sender').setValue('Sam Example');
    mockGetters['user/isLoggedIn'] = true;
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    mockGetters['user/isLoggedIn'] = false;
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Sam Example');
    wrapper.destroy();
  });

  it('fills a cleared sender field with the account name on the next login', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage(profile);
    await wrapper.find('#constructor-sender').setValue('');
    mockGetters['persistedCustomerData/firstName'] = 'Alex';
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Alex Example');
    wrapper.destroy();
  });
});
