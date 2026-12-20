import {
  mockPush,
  mockDispatch,
  mockProduct,
  mockProducts,
  mockGetters,
  selectValue,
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

  it('distinguishes loading, failed, unavailable and available shipping and tax rates', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleBudsie:US'];
    Vue.set(entries, 'simpleBudsie:US', { status: 'loading' });
    const wrapper = await renderProductPage(profile);
    const summary = () => wrapper.find('.constructor-summary');
    expect(summary().text()).toContain('—');
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().find('._note').exists()).toBe(false);
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, 'simpleBudsie:US', { status: 'failed' });
    await Vue.nextTick();
    expect(summary().text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().findAll('button')).toHaveLength(1);
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, 'simpleBudsie:US', { status: 'loaded', rates: { ...loaded.rates, prices: { ...loaded.rates.prices, 1: null } } });
    await Vue.nextTick();
    expect(summary().text()).toContain("Sorry, we currently don't ship to United States.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(summary().text()).toContain('$305.00');
    expect(summary().find('.constructor-preview').text()).toContain('$305.00');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(3);
    wrapper.destroy();
  });

  it('converts the USD value and rows normally while preserving the USD preview', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleSelfie:US'];
    Vue.set(entries, 'simpleSelfie:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    const wrapper = await renderProductPage(profile);
    await chooseRadio(wrapper, 'product', 'selfie');
    expect(summaryAmounts(wrapper)).toEqual(['€111.76', '€19.81', '€1.73', '€133.30']);
    expect(wrapper.find('._shipping').text()).toContain('€19.81');
    expect(wrapper.text()).not.toContain('balance covers');
    expect((wrapper.vm as any).amount).toBe(15500);
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(3);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('€133.30');
    expect(wrapper.find('[data-submit]').text()).toBe('Add to Cart');
    expect(wrapper.find('._mobile-bar').text()).toContain('€133.30');
    expect(wrapper.find('.constructor-preview').text()).toContain('$155.00');
    wrapper.destroy();
  });

  it('converts each USD row and the final rounded balance independently', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.8502;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleBudsie:US'];
    Vue.set(entries, 'simpleBudsie:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 10, shippingTaxRate: 0 } });
    const wrapper = await renderProductPage(profile);
    expect(summaryAmounts(wrapper)).toEqual(['€118.18', '€25.38', '€0.98', '€144.53']);
    expect((wrapper.vm as any).amount).toBe(17000);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).toContain('€146.20');
    wrapper.destroy();
  });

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

  it('converts the aggregate of cent-precise upgrades', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      faux_furs: mockProduct(3, 'faux_furs', 15.01),
      sneak_peek: mockProduct(4, 'sneak_peek', 69.01)
    };
    const wrapper = await renderProductPage(profile);
    expect(wrapper.findComponent({ name: 'ConstructorUpgradeGroup' }).text()).toContain('+ €72.26');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(summaryAmounts(wrapper)).toEqual(['€239.08', '€144.51', '€19.69', '€0.91', '€404.20']);
    wrapper.destroy();
  });

  it('converts USD row totals independently and accepts normal one-cent display gaps', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleSelfie:US'];
    Vue.set(entries, 'simpleSelfie:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    mockGetters['currency/getCurrencyExchangeRate'] = 0.861;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const wrapper = await renderProductPage(profile);
    await chooseRadio(wrapper, 'product', 'selfie');
    const rows = () => wrapper.find('.constructor-summary').findAll('._row');
    expect(summaryAmounts(wrapper)).toEqual(['€111.89', '€19.84', '€1.73', '€133.45']);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86134;
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(rows().at(0).find('._row-price').text()).toBe('€223.86');
    expect(rows().at(0).find('._row-label').text()).toContain('€111.93 each');
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    for (let count = 0; count < 3; count++) await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(rows().at(0).find('._row-price').text()).toBe('€558.79');
    mockGetters['currency/getCurrencyExchangeRate'] = 0.861234567891;
    await Vue.nextTick();
    expect(rows().at(0).find('._row-price').text()).toBe('€559.59');
    wrapper.destroy();
  });

  it('only dispatches on country changes and ignores old-country responses', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    Vue.set(entries, 'simpleBudsie:CA', { status: 'failed' });
    const wrapper = await renderProductPage(profile);
    const calls = () => mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates');
    expect(calls()).toHaveLength(3);
    expect(calls().map(call => call[1].sku)).toEqual(['simpleBudsie', 'simpleSelfie', 'specialtyCommission']);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'product', 'selfie');
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(calls()).toHaveLength(3);
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(calls()).toHaveLength(6);
    await chooseRadio(wrapper, 'product', 'budsie');
    expect(wrapper.text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    await selectValue(wrapper, 'constructor-country', 'US');
    expect(calls()).toHaveLength(9);
    Vue.set(entries, 'simpleBudsie:CA', { status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 99900, 2: 99900 } } });
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).not.toContain('999');
    Vue.set(entries, 'simpleBudsie:CA', { status: 'failed' });
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(calls()).toHaveLength(12);
    expect(calls()[9][1]).toEqual({ sku: 'simpleBudsie', countryId: 'CA' });
    wrapper.destroy();
  });

  it('shows aggregate upgrades and every summary amount in cents', async () => {
    const wrapper = await renderProductPage(profile);
    const upgradesSwitch = () => wrapper.find('.constructor-upgrades ._switch-label');
    expect(upgradesSwitch().text()).toContain('Include the most popular upgrades');
    expect(upgradesSwitch().text()).toContain('+ $84');
    expect(upgradesSwitch().text()).not.toContain('each');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(upgradesSwitch().text()).toContain('+ $84.00 each');
    expect(summaryAmounts(wrapper)).toEqual(['$278.00', '$22.90', '$4.10', '$305.00']);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(summaryAmounts(wrapper)).toEqual(['$278.00', '$168.00', '$22.90', '$1.10', '$470.00']);
    for (let count = 0; count < 5; count++) {
      await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    }
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('value')).toBe(5);
    expect(wrapper.find('.constructor-selection').text()).not.toMatch(/limit|maximum/i);
    wrapper.destroy();
  });

  it('itemizes single and multiple gifts with a separate value row and no struck prices', async () => {
    const wrapper = await renderProductPage(profile);
    const summary = () => wrapper.find('.constructor-summary');
    const rows = () => summary().findAll('._row').wrappers.map(item => [
      item.find('._row-label').text().replace(/\s+/g, ' '),
      item.find('._row-price').text()
    ]);
    expect(summary().text()).toContain('Your gift');
    expect(summary().text()).toContain('What your gift covers');
    expect(wrapper.find('._heading').text()).toContain('Build your gift');
    expect(rows()).toEqual([
      ['Budsie', '$139.00'],
      ['Shipping & taxes · US', '$15.95'],
      ['Rounded up to the nearest $5', '$0.05']
    ]);
    expect(summary().find('del').exists()).toBe(false);
    expect(summary().find('.-total').exists()).toBe(false);
    expect(summary().find('._value').text()).toContain('Gift card value');
    expect(summary().find('._value-amount').text()).toBe('$155.00');
    expect(summary().find('._explanation').text()).toContain('rounded up to the nearest $5');
    expect(summary().find('._next').text()).toBe('Next: Personalize');
    expect(summary().find('._reassurance').text()).toBe('Arrives by email in minutes — or on the date you choose.');
    expect(wrapper.text()).not.toContain('balance covers');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(rows()).toEqual([
      ['2 × Budsie $139.00 each', '$278.00'],
      ['Popular upgrades', '$168.00'],
      ['Shipping & taxes · US', '$22.90'],
      ['Rounded up to the nearest $5', '$1.10']
    ]);
    expect(summary().find('._value-amount').text()).toBe('$470.00');
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(rows()[2][0]).toBe('Shipping & taxes · CA');
    await chooseRadio(wrapper, 'product', 'budsie');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Personalize & send');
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

  it('shows current catalog prices on upgrades without struck regular prices', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      faux_furs: mockProduct(3, 'faux_furs', 15, 10)
    };
    const wrapper = await renderProductPage(profile);
    const upgrades = wrapper.findComponent({ name: 'ConstructorUpgradeGroup' });
    expect(upgrades.find('._switch-price').text()).toBe('+ $79.00');
    expect(upgrades.find('del').exists()).toBe(false);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    const upgradeRow = wrapper.find('.constructor-summary').findAll('._row').at(1);
    expect(upgradeRow.find('._row-label').text()).toContain('Popular upgrades');
    expect(upgradeRow.find('._row-price').text()).toBe('$158.00');
    wrapper.destroy();
  });

  it(
    'converts displayed amounts but not the preview or submitted USD amount, ' + 'and retains input after rejection',
    async () => {
      mockGetters['currency/getCurrencyExchangeRate'] = 2;
      mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
      const wrapper = await renderProductPage(profile);
      expect(wrapper.text()).toContain('€310');
      await wrapper.find('[data-next]').trigger('click');
      expect(wrapper.find('.constructor-preview').text()).toContain('$155.00');
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      mockDispatch.mockImplementation((name: string) =>
        name === 'cart/addItem' ? Promise.reject(new Error('rejected')) : Promise.resolve({})
      );
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(mockDispatch).toHaveBeenCalledWith(
        'cart/addItem',
        expect.objectContaining({
          productToAdd: expect.objectContaining({
            product_option: {
              extension_attributes: {
                am_giftcard_options: expect.objectContaining({ am_giftcard_amount_custom: 155 }),
                budsies_gift_card_builder_choices: expect.any(Object)
              }
            }
          })
        })
      );
      expect(mockDispatch).toHaveBeenCalledWith(
        'notification/spawnNotification',
        expect.objectContaining({ type: 'danger' })
      );
      expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
      expect(mockPush).not.toHaveBeenCalled();
      wrapper.destroy();
    }
  );
});
