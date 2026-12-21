import Vue from 'vue';
import {
  mockDispatch,
  mockEvents,
  mockGetters,
  chooseRadio,
  flush,
  fillNames,
  openDelivery,
  pressBar,
  profileCases,
  renderPage,
  renderProductPage,
  resetPageState
} from './constructor-fixtures';

type Page = Awaited<ReturnType<typeof renderPage>>;

const stepOf = (wrapper: Page) => (wrapper.vm as any).step as number;
const errors = (wrapper: Page) => wrapper.findAll('.constructor-personal .sf-input__error-message').wrappers.map(error => error.text()).filter(Boolean);
const added = () => mockDispatch.mock.calls.filter(([name]) => name === 'cart/addItem');
const presetButtons = (wrapper: Page) => wrapper.findAll('.constructor-selection ._amounts button');
const signedIn = () => {
  mockGetters['user/isLoggedIn'] = true;
  mockGetters['persistedCustomerData/firstName'] = 'Sam';
  mockGetters['persistedCustomerData/lastName'] = 'Example';
};
const endSession = async () => {
  mockGetters['user/isLoggedIn'] = false;
  mockEvents['user-after-logout']();
  await Vue.nextTick();
};
const next = async (wrapper: Page) => {
  await wrapper.find('[data-next]').trigger('click');
  await flush();
  await Vue.nextTick();
};

describe.each(profileCases)('Gift card constructor page: review corrections: %s', (_name, profile) => {
  beforeEach(resetPageState);

  describe('a sender that disappears after Personalize', () => {
    const prefilled = async () => {
      signedIn();
      const wrapper = await renderPage(profile);
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-message').setValue('Merry Christmas');
      await next(wrapper);
      return wrapper;
    };

    it('returns from Amount to Personalize, keeps the draft and continues to Amount again', async () => {
      const wrapper = await prefilled();
      await presetButtons(wrapper).at(0).trigger('click');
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
      await presetButtons(wrapper).at(0).trigger('click');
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

    it('returns from the mobile bar on Delivery the same way', async () => {
      const wrapper = await prefilled();
      await presetButtons(wrapper).at(0).trigger('click');
      await pressBar(wrapper);
      await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
      await endSession();
      await wrapper.find('[data-bar-action]').trigger('click');
      await flush();
      expect(stepOf(wrapper)).toBe(1);
      expect(added()).toHaveLength(0);
      wrapper.destroy();
    });
  });

  describe('Edit card from Amount', () => {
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
      await presetButtons(wrapper).at(1).trigger('click');
      const choice = (wrapper.vm as any).amountChoice;
      await wrapper.find('[data-edit-card]').trigger('click');
      await flush();
      await wrapper.find('#constructor-message').setValue('Hello');
      await next(wrapper);
      expect(stepOf(wrapper)).toBe(2);
      expect((wrapper.vm as any).amountChoice).toBe(choice);
      wrapper.destroy();
    });

    it('still returns straight to Delivery when the edit starts there', async () => {
      const wrapper = await renderProductPage(profile);
      await openDelivery(wrapper);
      await wrapper.find('[data-edit-card]').trigger('click');
      await flush();
      await next(wrapper);
      expect(stepOf(wrapper)).toBe(3);
      wrapper.destroy();
    });
  });

  it('suggests the general message example before any product or amount is chosen', async () => {
    const wrapper = await renderPage(profile);
    const placeholder = wrapper.find('#constructor-message').attributes('placeholder');
    expect(placeholder).toMatch(/what you (create|choose)\./);
    expect(placeholder).not.toMatch(/draw|photo/);
    wrapper.destroy();
  });

  describe('scheduling availability', () => {
    it('offers scheduling copy when delivery settings allow it', async () => {
      const wrapper = await renderProductPage(profile);
      expect(wrapper.find('.constructor-summary ._reassurance').text()).toBe('Arrives by email in minutes — or on the date you choose.');
      await pressBar(wrapper);
      expect(wrapper.text()).toContain('Send it now or schedule a surprise.');
      wrapper.destroy();
    });

    it('offers only immediate delivery wording when no time zone is available', async () => {
      mockGetters['backend-settings/getSettingByCompositeKey'] = () => undefined;
      const wrapper = await renderProductPage(profile);
      expect(wrapper.find('.constructor-summary ._reassurance').text()).toBe('Arrives by email in minutes.');
      await pressBar(wrapper);
      await chooseRadio(wrapper, 'constructor-route', 'direct');
      expect(wrapper.text()).not.toMatch(/schedule a surprise/i);
      expect(wrapper.text()).toContain('Send it right after checkout.');
      wrapper.destroy();
    });
  });
});

describe('Gift card constructor page: Budsies upgrade names', () => {
  beforeEach(resetPageState);

  it('names the active upgrades once in the recap and keeps one aggregate cost row', async () => {
    const budsies = profileCases.find(([name]) => name === 'budsies');
    if (!budsies) throw new Error('The Budsies profile is missing');
    const profile = budsies[1];
    const wrapper = await renderProductPage(profile);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await pressBar(wrapper);
    const mini = wrapper.find('.constructor-mini-summary');
    expect(mini.text().match(/Faux Fur Fabrics/g)).toHaveLength(1);
    expect(mini.findAll('._row-label').wrappers.filter(row => row.text() === 'Popular upgrades')).toHaveLength(1);
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'product', profile.otherProduct.id);
    await pressBar(wrapper);
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('Voice Recorder + Sewn-in Pouch');
    expect(wrapper.find('.constructor-mini-summary').text()).not.toContain('Faux Fur Fabrics');
    wrapper.destroy();
  });
});
