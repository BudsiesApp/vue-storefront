import {
  mockDispatch,
  mockGetters,
  selectField,
  selectValue,
  chooseRadio,
  renderProductPage,
  resetPageState,
  profileCases
} from './constructor-fixtures';
import Vue from 'vue';

const states: { id: number; name: string }[] = require('@vue-storefront/i18n/resource/states.json').US;
const california = '12';
const georgia = '19';
const puertoRico = '52';
const texas = '57';
const noTaxRegion = '1';
const pair = (goodsTaxRate: number, shippingTaxRate: number) => ({ goodsTaxRate, shippingTaxRate });
const setEntry = (key: string, prices: Record<number, number>, regionTaxRates: Record<number, any>) =>
  Vue.set(mockGetters['giftCard/shippingAndTaxRates'], key, {
    status: 'loaded', rates: { ...pair(11.75, 11.75), regionTaxRates, prices }
  });
const budsiePrices = { 1: 1595, 2: 2290, 3: 2985, 4: 3580, 5: 4175 };
type Page = Awaited<ReturnType<typeof renderProductPage>>;
const stateField = (wrapper: Page) => selectField(wrapper, 'constructor-state');
const shownStateField = (wrapper: Page) => {
  const field = stateField(wrapper);
  if (!field) throw new Error('State selector is hidden');
  return field;
};
const shownName = (wrapper: Page) => shownStateField(wrapper).find('.multiselect__single').text();
const destinationRows = (wrapper: Page) => wrapper.findAll('._shipping-row').wrappers.map(row => [
  row.find('._shipping-label').text().replace(/:.*$/, ''),
  row.find('._shipping-price').text()
]);
// Shipping and estimated taxes are two rows, or one combined row, as the storefront displays them.
const rowsFor = (separate: boolean, place: string, shipping: string, taxes: string, combined: string) => separate
  ? { labels: [`Shipping to ${place}`, `Estimated taxes to ${place}`], prices: [shipping, taxes] }
  : { labels: [`Shipping & taxes to ${place}`], prices: [combined] };
const loadRequests = () => mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates');

describe.each(profileCases)('Gift card constructor page: recipient US state: %s', (_name, profile) => {
  const separate = profile.config.shippingDisplay === 'separate';
  const ratesKey = `${profile.shippingSku}:US`;
  const rows = (place: string, shipping: string, taxes: string, combined: string) => rowsFor(separate, place, shipping, taxes, combined);
  const summaryRow = (kind: 'shipping' | 'taxes', place: string) => separate
    ? (kind === 'shipping' ? `Shipping · ${place}` : `Estimated taxes · ${place}`)
    : `Shipping & taxes · ${place}`;
  beforeEach(() => {
    resetPageState();
    setEntry(ratesKey, budsiePrices, {
      12: pair(11.75, 0), 19: pair(9, 9), 52: pair(11.5, 11.5), 57: pair(11.75, 11.75), 1: pair(0, 0)
    });
  });

  it('offers "I don\'t know" first and selected, above every checkout region, and lets the buyer continue', async () => {
    const wrapper = await renderProductPage(profile);
    const options = shownStateField(wrapper).props('options') as { value: string; name: string }[];
    expect(options).toHaveLength(states.length + 1);
    expect(options[0]).toMatchObject({ value: 'unknown', name: "I don't know" });
    expect(options.slice(1).map(option => option.value)).toEqual(states.map(state => String(state.id)));
    expect(shownStateField(wrapper).findAll('.multiselect__element .multiselect__option').at(0).text()).toBe("I don't know");
    expect(shownName(wrapper)).toBe("I don't know");
    expect(wrapper.find('label[id=constructor-state-label]').text()).toContain('state');
    expect((wrapper.vm as any).amount).toBe(17500);
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.vm as any).step).toBe(2);
    wrapper.destroy();
  });

  it('keeps the chosen state when a typed name is left without choosing a result', async () => {
    const wrapper = await renderProductPage(profile);
    const input = shownStateField(wrapper).find('input.multiselect__input');
    (input.element as HTMLInputElement).value = 'California';
    await input.trigger('change');
    expect(shownName(wrapper)).toBe("I don't know");
    expect((wrapper.vm as any).amount).toBe(17500);
    wrapper.destroy();
  });

  it('values the gift with the chosen state, restores the nationwide estimate and sends no requests', async () => {
    const wrapper = await renderProductPage(profile);
    const requests = loadRequests().length;
    await selectValue(wrapper, 'constructor-state', california);
    expect(destinationRows(wrapper).map(row => row[0])).toEqual(rows('California', '', '', '').labels);
    expect(wrapper.find('.constructor-summary').text()).toContain(summaryRow('shipping', 'California'));
    expect(wrapper.find('.constructor-summary').text()).toContain(summaryRow('taxes', 'California'));
    expect(destinationRows(wrapper).map(row => row[1])).toEqual(rows('California', '$15.95', '$16.34', '$32.29').prices);
    expect((wrapper.vm as any).amount).toBe(17500);
    await selectValue(wrapper, 'constructor-state', georgia);
    expect(destinationRows(wrapper).map(row => row[1])).toEqual(rows('Georgia', '$15.95', '$13.95', '$29.90').prices);
    expect((wrapper.vm as any).amount).toBe(17000);
    await selectValue(wrapper, 'constructor-state', 'unknown');
    expect(destinationRows(wrapper).map(row => row[0])).toEqual(rows('the United States', '', '', '').labels);
    expect(wrapper.find('.constructor-summary').text()).toContain(summaryRow('shipping', 'US'));
    expect(wrapper.find('.constructor-summary').text()).toContain(summaryRow('taxes', 'US'));
    expect(destinationRows(wrapper).map(row => row[1])).toEqual(rows('US', '$15.95', '$18.21', '$34.16').prices);
    expect((wrapper.vm as any).amount).toBe(17500);
    await selectValue(wrapper, 'constructor-state', noTaxRegion);
    expect(destinationRows(wrapper).map(row => row[1])).toEqual(rows('', '$15.95', '$0.00', '$15.95').prices);
    expect((wrapper.vm as any).amount).toBe(15500);
    await selectValue(wrapper, 'constructor-state', texas);
    expect((wrapper.vm as any).amount).toBe(17500);
    expect(loadRequests()).toHaveLength(requests);
    wrapper.destroy();
  });

  it('applies the chosen state to each product\'s own rates', async () => {
    const other = profile.otherProduct;
    setEntry(`${other.shippingSku}:US`, { 1: 695, 2: 895, 3: 1595, 4: 1795, 5: 1895 }, { 12: pair(0, 0), 19: pair(9, 9) });
    const wrapper = await renderProductPage(profile);
    await selectValue(wrapper, 'constructor-state', california);
    expect((wrapper.vm as any).amount).toBe(17500);
    await chooseRadio(wrapper, 'product', other.id);
    expect((wrapper.vm as any).amount).toBe(other.amountWithoutStateTax);
    expect((wrapper.vm as any).usState).toBe(california);
    await chooseRadio(wrapper, 'product', profile.productId);
    expect((wrapper.vm as any).amount).toBe(17500);
    wrapper.destroy();
  });

  it('keeps placeholders while rates are pending and applies the chosen pair once they arrive', async () => {
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], ratesKey, { status: 'loading' });
    const wrapper = await renderProductPage(profile);
    await selectValue(wrapper, 'constructor-state', california);
    expect(destinationRows(wrapper).map(row => row[1])).toEqual(rows('', '—', '—', '—').prices);
    expect((wrapper.vm as any).amount).toBeUndefined();
    setEntry(ratesKey, budsiePrices, { 12: pair(11.75, 0) });
    await Vue.nextTick();
    expect((wrapper.vm as any).amount).toBe(17500);
    expect(destinationRows(wrapper).map(row => row[1])).toEqual(rows('', '$15.95', '$16.34', '$32.29').prices);
    wrapper.destroy();
  });

  it('hides the selector and ignores the state for other countries and amount gifts', async () => {
    const wrapper = await renderProductPage(profile);
    await selectValue(wrapper, 'constructor-state', georgia);
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(stateField(wrapper)).toBeUndefined();
    expect((wrapper.vm as any).amount).toBe(17000);
    await selectValue(wrapper, 'constructor-country', 'US');
    expect(shownName(wrapper)).toBe('Georgia');
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    expect(stateField(wrapper)).toBeUndefined();
    expect((wrapper.vm as any).amount).toBe(10000);
    wrapper.destroy();
  });

  it('shows the chosen state with the country in the step 2 recap and retains it when going back', async () => {
    const wrapper = await renderProductPage(profile);
    await selectValue(wrapper, 'constructor-state', puertoRico);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('Puerto Rico, United States');
    (wrapper.vm as any).step = 1;
    await Vue.nextTick();
    expect(shownName(wrapper)).toBe('Puerto Rico');
    await selectValue(wrapper, 'constructor-state', 'unknown');
    await wrapper.find('[data-next]').trigger('click');
    const recap = wrapper.find('.constructor-mini-summary').text();
    expect(recap).not.toContain('United States');
    expect(recap).not.toContain("I don't know");
    wrapper.destroy();
  });
});
