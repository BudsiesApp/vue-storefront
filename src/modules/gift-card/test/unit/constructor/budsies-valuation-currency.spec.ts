import {
  mockGetters,
  chooseRadio,
  renderProductPage,
  resetPageState,
  profiles
} from './constructor-fixtures';
import Vue from 'vue';

type Page = Awaited<ReturnType<typeof renderProductPage>>;
const summaryAmounts = (wrapper: Page) => [
  ...wrapper.find('.constructor-summary').findAll('._row ._row-price').wrappers.map(price => price.text()),
  wrapper.find('.constructor-summary ._value-amount').text()
];

describe('Budsies Gift card constructor page: valuation and currency', () => {
  const profile = profiles[1];

  beforeEach(resetPageState);

  it('keeps the combined shipping line but hides zero rounding', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleBudsie:US'];
    Vue.set(entries, 'simpleBudsie:US', { status: 'loaded', rates: { ...loaded.rates, prices: { ...loaded.rates.prices, 1: 1600 } } });
    const wrapper = await renderProductPage(profile);
    const summary = wrapper.find('.constructor-summary');
    expect(summary.text()).toContain('Shipping & taxes');
    expect(summary.text()).toContain('$16.00');
    expect(summary.text()).not.toContain('Rounded up to the nearest $5');
    expect(summary.text()).toContain('$155.00');
    wrapper.destroy();
  });

  it('names the upgrades with the gift copy for each plush, without per-row prices', async () => {
    const wrapper = await renderProductPage(profile);
    const rows = () => wrapper.findAll('.constructor-upgrades ._upgrade').wrappers.map(row => [
      row.find('._upgrade-name').text(), row.find('._upgrade-description').text()
    ]);
    expect(rows()).toEqual([
      ['Faux Fur Fabrics', 'Specialty faux fur, matched as closely as possible to the drawing.'],
      ['Sneak Peek + Design Guarantee', 'A preview photo before it’s finished, plus a few rounds of changes.']
    ]);
    expect(wrapper.find('.constructor-upgrades ._upgrade').text()).not.toContain('$');
    await chooseRadio(wrapper, 'product', 'selfie');
    expect(rows()).toEqual([
      ['Sneak Peek', "A preview photo before it's finished."],
      ['Voice Recorder + Sewn-in Pouch', 'A recorded message they can play from a pouch inside their Selfie.']
    ]);
    expect(wrapper.find('.constructor-upgrades ._switch-price').text()).toBe('+ $86.00');
    wrapper.destroy();
  });

});
