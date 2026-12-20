import {
  mockDispatch,
  mockGetters,
  selectValue,
  chooseRadio,
  renderPage,
  renderProductPage,
  resetPageState,
  profiles
} from './constructor-fixtures';
import Vue from 'vue';

type Page = Awaited<ReturnType<typeof renderPage>>;
const summaryAmounts = (wrapper: Page) => [
  ...wrapper.find('.constructor-summary').findAll('._row ._row-price').wrappers.map(price => price.text()),
  wrapper.find('.constructor-summary ._value-amount').text()
];

describe('Petsies Gift card constructor page: valuation and currency', () => {
  const profile = profiles[0];

  beforeEach(resetPageState);

  it('keeps hidden preferences until the shortcut clears them, and prices the eligible set independently', async () => {
    const wrapper = await renderProductPage(profile);
    const switches = () => wrapper.findAll('.constructor-upgrades input').wrappers.map(input => (input.element as HTMLInputElement).checked);
    const popular = () => wrapper.find('[name=constructor-popular]');
    const full = () => wrapper.find('._full-price').text();
    const count = () => wrapper.find('.constructor-upgrades ._count').text();
    expect(switches()).toEqual([false, false, false]);
    expect(count()).toBe('0 of 2 selected');
    await popular().setChecked();
    await chooseRadio(wrapper, 'product', 'forevers_24');
    expect(switches()).toEqual([false, true, false, true]);
    expect(count()).toBe('2 of 3 selected');
    expect(full()).toBe('Full set: $104.00 per plush');
    await wrapper.find('input[value=toeBeans]').setChecked();
    expect(switches()).toEqual([true, true, true, true]);
    await chooseRadio(wrapper, 'product', 'huggables');
    expect(switches()).toEqual([true, true, true]);
    expect(count()).toBe('2 of 2 selected');
    expect(full()).toBe('Full set: $42.00 per plush');
    expect(wrapper.find('.constructor-summary').text()).not.toContain('Toe Beans');
    await wrapper.find('input[value=weightedPlush]').setChecked(false);
    await chooseRadio(wrapper, 'product', 'forevers_16');
    expect(switches()).toEqual([false, true, true, false]);
    await popular().setChecked();
    await chooseRadio(wrapper, 'product', 'huggables');
    await popular().setChecked(false);
    await chooseRadio(wrapper, 'product', 'forevers_24');
    expect(switches()).toEqual([false, false, false, false]);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    await Vue.nextTick();
    expect(full()).toBe('Full set: €89.44 per plush');
    wrapper.destroy();
  });

  it('uses only current weighted rates and never dispatches for quantity or virtual upgrades', async () => {
    const wrapper = await renderProductPage(profile);
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const weighted = () => wrapper.find('input[value=weightedPlush]');
    const requests = () => mockDispatch.mock.calls.filter(([action, params]) => action === 'giftCard/loadShippingAndTaxRates' && params.upgradeSku);
    const balance = () => wrapper.find('.constructor-summary ._value-amount').text();
    expect(balance()).toBe('$155.00');
    await weighted().setChecked();
    expect(balance()).toBe('—');
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._step[aria-current=step]').text()).toContain('Build your gift card');
    await weighted().setChecked(false);
    Vue.set(entries, 'simpleForeversDog_small:US:weighted_plushies', { status: 'failed' });
    await Vue.nextTick();
    expect(balance()).toBe('$155.00');
    await weighted().setChecked();
    expect(balance()).toBe('—');
    Vue.set(entries, 'simpleForeversDog_small:US:weighted_plushies', { status: 'loaded', rates: { ...entries['simpleForeversDog_small:US'].rates, prices: { 1: null } } });
    await Vue.nextTick();
    expect(balance()).toBe('—');
    await chooseRadio(wrapper, 'product', 'forevers_16');
    expect(balance()).not.toBe('—');
    await wrapper.find('input[value=toeBeans]').setChecked();
    await wrapper.find('input[value=sneakPeek]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(requests()).toHaveLength(3);
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(requests()[3][1]).toEqual({ sku: 'simpleForeversDog_medium', countryId: 'CA', upgradeSku: 'weighted_plushies' });
    expect(balance()).toBe('—');
    wrapper.destroy();
  });

  it('lists shipping and estimated taxes as separate rows without a rounding row', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleForeversDog_small:US'];
    Vue.set(entries, 'simpleForeversDog_small:US', { status: 'loaded', rates: { ...loaded.rates, prices: { ...loaded.rates.prices, 1: 1600 } } });
    const wrapper = await renderProductPage(profile);
    const summary = wrapper.find('.constructor-summary');
    expect(summary.text()).toContain('Shipping · US');
    expect(summary.text()).toContain('Estimated taxes · US');
    expect(summary.text()).toContain('$16.00');
    expect(summary.text()).not.toContain('Rounded up to the nearest $5');
    expect(summary.text()).not.toContain('Shipping & taxes');
    expect(summary.text()).toContain('$155.00');
    wrapper.destroy();
  });

  it('names the upgrade with the gift copy for each eligible product and hides it for the others', async () => {
    const wrapper = await renderProductPage(profile);
    const rows = () => wrapper.findAll('.constructor-upgrades ._upgrade').wrappers.map(row => [
      row.find('._upgrade-name').text(), row.find('._upgrade-description').text()
    ]);
    expect(rows()).toEqual([
      ['Sneak Peek + Design Guarantee', 'A preview photo before it’s finished, plus a few rounds of changes.'],
      ['Weighted Plush', expect.stringContaining('sewn-in weighted insert')]
    ]);
    expect(wrapper.find('.constructor-upgrades ._upgrade').text()).toContain('$69.00');
    expect(wrapper.find('.constructor-upgrades ._upgrade img').attributes('alt')).toBe('Sneak Peek + Design Guarantee');
    await chooseRadio(wrapper, 'product', 'golf_head_covers');
    expect(rows()).toEqual([['Sneak Peek', 'Review the finished cover and request a few rounds of changes.']]);
    expect(wrapper.find('[name=constructor-popular]').exists()).toBe(false);
    expect(wrapper.find('.constructor-upgrades ._switch-price').text()).toBe('+ $49.00');
    await chooseRadio(wrapper, 'product', 'huggables');
    expect(rows()).toEqual([[
      'Sneak Peek',
      'A preview photo of the finished plush, plus a few rounds of changes. Every Huggable already includes an artwork preview.'
    ], ['Weighted Plush', expect.stringContaining('sewn-in weighted insert')]]);
    expect(wrapper.find('.constructor-upgrades ._switch-price').text()).toBe('+ $17.00');
    for (const product of ['pajamas', 'pet_pillows', 'pet_photo_blankets']) {
      await chooseRadio(wrapper, 'product', product);
      expect(wrapper.find('.constructor-upgrades').exists()).toBe(false);
    }
    wrapper.destroy();
  });

  it('keeps the upgrade preference across products that cannot use it', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect((wrapper.vm as any).amount).toBe(22500);
    await chooseRadio(wrapper, 'product', 'pajamas');
    expect(wrapper.find('.constructor-summary').text()).not.toContain('Sneak Peek');
    expect((wrapper.vm as any).amount).toBe(7000);
    await chooseRadio(wrapper, 'product', 'huggables');
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(true);
    expect(wrapper.find('.constructor-summary').text()).toContain('Sneak Peek');
    wrapper.destroy();
  });

});
