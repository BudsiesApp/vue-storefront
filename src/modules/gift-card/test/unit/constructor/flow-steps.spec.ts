import Vue from 'vue';
import {
  mockDispatch,
  mockEvents,
  mockGetters,
  mockRoute,
  renderPage,
  renderProductPage,
  fillNames,
  chooseRadio,
  flush,
  pressBar,
  resetPageState,
  profileCases
} from './constructor-fixtures';

describe.each(profileCases)('Gift card constructor page: three-step flow: %s', (_name, profile) => {
  beforeEach(resetPageState);

  const stepOf = (wrapper: { vm: unknown }) => (wrapper.vm as any).step as number;

  it('starts on Personalize, requires both names and keeps the indicator for finished steps only', async () => {
    const wrapper = await renderPage(profile);
    expect(stepOf(wrapper)).toBe(1);
    expect(wrapper.findAll('._step-button').wrappers.map(button => button.attributes('disabled'))).toEqual(['disabled', 'disabled', 'disabled']);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(1);
    await fillNames(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(2);
    const buttons = wrapper.findAll('._step-button').wrappers.map(button => button.attributes('disabled'));
    expect(buttons).toEqual([undefined, 'disabled', 'disabled']);
    wrapper.destroy();
  });

  it('moves keyboard focus to the new step heading after a successful Next and leaves it in place when Next is refused', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const wrapper = await renderPage(profile, host);
    const heading = () => wrapper.find('._step-title h1').element as HTMLElement;
    // A control after the heading in document order is reachable by Tab once the heading holds focus.
    const followsHeading = (selector: string) =>
      Boolean(heading().compareDocumentPosition(wrapper.find(selector).element) & Node.DOCUMENT_POSITION_FOLLOWING);

    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(document.activeElement).not.toBe(heading());

    await fillNames(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(2);
    expect(document.activeElement).toBe(heading());
    expect(followsHeading('input[name=product]')).toBe(true);

    await chooseRadio(wrapper, 'product', profile.productId);
    await wrapper.find('[data-bar-action]').trigger('click');
    await flush();
    await Vue.nextTick();
    expect(stepOf(wrapper)).toBe(3);
    expect(document.activeElement).toBe(heading());
    expect(followsHeading('input[name=constructor-route]')).toBe(true);
    expect(followsHeading('[data-bar-action]')).toBe(true);
    wrapper.destroy();
    host.remove();
  });

  it('moves to finished steps from the indicator and returns straight to Delivery after a card edit', async () => {
    const wrapper = await renderProductPage(profile);
    const disabled = () => wrapper.findAll('._step-button').wrappers.map(button => button.attributes('disabled'));
    await pressBar(wrapper);
    expect(stepOf(wrapper)).toBe(3);
    expect(disabled()).toEqual([undefined, undefined, 'disabled']);
    await wrapper.find('[data-step="2"]').trigger('click');
    expect(stepOf(wrapper)).toBe(2);
    expect(disabled()).toEqual([undefined, 'disabled', 'disabled']);
    await pressBar(wrapper);
    await wrapper.find('[data-step="1"]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(1);
    expect(disabled()).toEqual(['disabled', 'disabled', undefined]);
    await wrapper.find('#constructor-recipient').setValue('Maya');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(stepOf(wrapper)).toBe(3);
    expect(wrapper.find('.constructor-preview-panel').text()).toContain('For Maya');
    wrapper.destroy();
  });

  it('opens the printing guide on arrival at /giftcards/#printing', async () => {
    mockRoute.hash = '#printing';
    const wrapper = await renderPage(profile);
    await flush();
    expect(wrapper.find('.constructor-print-guide').exists()).toBe(true);
    wrapper.destroy();
  });

  describe('a sender that disappears after Personalize', () => {
    const errors = (wrapper: Awaited<ReturnType<typeof renderPage>>) =>
      wrapper.findAll('.constructor-personal .sf-input__error-message').wrappers.map(error => error.text()).filter(Boolean);
    const added = () => mockDispatch.mock.calls.filter(([name]) => name === 'cart/addItem');
    const next = async (wrapper: Awaited<ReturnType<typeof renderPage>>) => {
      await wrapper.find('[data-next]').trigger('click');
      await flush();
      await Vue.nextTick();
    };
    const prefilled = async () => {
      mockGetters['user/isLoggedIn'] = true;
      mockGetters['persistedCustomerData/firstName'] = 'Sam';
      mockGetters['persistedCustomerData/lastName'] = 'Example';
      const wrapper = await renderPage(profile);
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-message').setValue('Merry Christmas');
      await next(wrapper);
      return wrapper;
    };
    const endSession = async () => {
      mockGetters['user/isLoggedIn'] = false;
      mockEvents['user-after-logout']();
      await Vue.nextTick();
    };

    it('returns from Amount to Personalize, keeps the draft and continues to Amount again', async () => {
      const wrapper = await prefilled();
      await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
      await endSession();
      await pressBar(wrapper);
      expect(stepOf(wrapper)).toBe(1);
      expect(errors(wrapper)).toHaveLength(1);
      expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
      expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('Merry Christmas');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await next(wrapper);
      expect(stepOf(wrapper)).toBe(2);
      expect((wrapper.vm as any).amountChoice).toBeTruthy();
      wrapper.destroy();
    });

    it('returns from Delivery to Personalize without adding the card and straight back to Delivery', async () => {
      const wrapper = await prefilled();
      await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
      await pressBar(wrapper);
      await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
      await endSession();
      await wrapper.find('[data-submit]').trigger('click');
      await flush();
      expect(stepOf(wrapper)).toBe(1);
      expect(errors(wrapper)).toHaveLength(1);
      expect(added()).toHaveLength(0);
      await wrapper.find('#constructor-sender').setValue('Sam');
      await next(wrapper);
      expect(stepOf(wrapper)).toBe(3);
      expect((wrapper.find('#constructor-buyer-email').element as HTMLInputElement).value).toBe('buyer@example.com');
      await wrapper.find('[data-submit]').trigger('click');
      await flush();
      expect(added()).toHaveLength(1);
      wrapper.destroy();
    });
  });

  describe('Edit card from Amount', () => {
    const next = async (wrapper: Awaited<ReturnType<typeof renderPage>>) => {
      await wrapper.find('[data-next]').trigger('click');
      await flush();
      await Vue.nextTick();
    };

    it('returns to Amount before a value is chosen, without completing Delivery', async () => {
      const wrapper = await renderPage(profile);
      await fillNames(wrapper);
      await next(wrapper);
      await wrapper.find('[data-edit-card]').trigger('click');
      await flush();
      expect(stepOf(wrapper)).toBe(1);
      expect(wrapper.find('[data-next]').text()).not.toContain('return to delivery');
      expect(wrapper.findAll('._step-button').wrappers.map(button => button.attributes('disabled'))).toEqual(['disabled', 'disabled', 'disabled']);
      await next(wrapper);
      expect(stepOf(wrapper)).toBe(2);
      wrapper.destroy();
    });

    it('returns to Amount with a chosen value retained, not to Delivery', async () => {
      const wrapper = await renderPage(profile);
      await fillNames(wrapper);
      await next(wrapper);
      await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
      const choice = (wrapper.vm as any).amountChoice;
      await wrapper.find('[data-edit-card]').trigger('click');
      await flush();
      await next(wrapper);
      expect(stepOf(wrapper)).toBe(2);
      expect((wrapper.vm as any).amountChoice).toBe(choice);
      wrapper.destroy();
    });
  });
});
