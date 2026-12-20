import {
  mockPush,
  mockDispatch,
  mockProduct,
  mockProducts,
  mockGetters,
  selectValue,
  chooseRadio,
  renderPage,
  renderProductPage,
  resetPageState,
  profileCases
} from './constructor-fixtures';
import Vue from 'vue';

type Page = Awaited<ReturnType<typeof renderPage>>;
const summaryAmounts = (wrapper: Page) => [
  ...wrapper.find('.constructor-summary').findAll('._row ._row-price').wrappers.map(price => price.text()),
  wrapper.find('.constructor-summary ._value-amount').text()
];
const rateCalls = () => mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates');

/** Storefront-specific rows and wording; the steps of every case are the same. */
const brand = {
  petsies: {
    otherConverted: ['€111.76', '€5.98', '€13.84', '€133.30'],
    otherShipping: ['€5.98', '€13.84'],
    shippingArea: (wrapper: Page) => wrapper.findAll('._shipping-row').wrappers.map(row => row.text()).join(' '),
    rowsConverted: ['€118.18', '€13.56', '€11.82', '€144.53'],
    centProducts: { sneak_peek: mockProduct(40, 'sneak_peek', 69.01) },
    upgradesComponent: 'ConstructorUpgrades',
    centSwitchPrice: '+ €59.35',
    centAmounts: ['€239.08', '€118.70', '€19.69', '€0.00', '€378.40'],
    otherGapsAmounts: ['€111.89', '€5.98', '€13.85', '€133.45'],
    upgradesSwitch: '.constructor-upgrades ._upgrade',
    switchPrice: '$69',
    oneAmounts: ['$278.00', '$22.90', '$0.00', '$305.00'],
    upgradedAmounts: ['$278.00', '$138.00', '$22.90', '$0.00', '$440.00'],
    summaryTitles: ['Your gift card', 'How we calculated your gift card'],
    singleRows: [['Forevers 10"', '$139.00'], ['Shipping · US', '$15.95'], ['Estimated taxes · US', '$0.00']],
    explanation: 'then round up to the nearest $5. Your friend can spend the full amount on anything at mypetsies.com.',
    upgradedRows: [
      ['2 × Forevers 10" $139.00 each', '$278.00'],
      ['Sneak Peek + Design Guarantee', '$138.00'],
      ['Shipping · US', '$22.90'],
      ['Estimated taxes · US', '$0.00']
    ],
    upgradedValue: '$440.00',
    canadaRows: [[2, 'Shipping · CA'], [3, 'Estimated taxes · CA']] as [number, string][],
    pricedProducts: { sneak_peek: mockProduct(40, 'sneak_peek', 69, 49) },
    pricedSwitch: '+ $49.00',
    pricedLabel: 'Sneak Peek + Design Guarantee',
    pricedRow: '$98.00'
  },
  budsies: {
    otherConverted: ['€111.76', '€19.81', '€1.73', '€133.30'],
    otherShipping: ['€19.81'],
    shippingArea: (wrapper: Page) => wrapper.find('._shipping').text(),
    rowsConverted: ['€118.18', '€25.38', '€0.98', '€144.53'],
    centProducts: { faux_furs: mockProduct(3, 'faux_furs', 15.01), sneak_peek: mockProduct(4, 'sneak_peek', 69.01) },
    upgradesComponent: 'ConstructorUpgradeGroup',
    centSwitchPrice: '+ €72.26',
    centAmounts: ['€239.08', '€144.51', '€19.69', '€0.91', '€404.20'],
    otherGapsAmounts: ['€111.89', '€19.84', '€1.73', '€133.45'],
    upgradesSwitch: '.constructor-upgrades ._switch-label',
    switchPrice: '$84',
    oneAmounts: ['$278.00', '$22.90', '$4.10', '$305.00'],
    upgradedAmounts: ['$278.00', '$168.00', '$22.90', '$1.10', '$470.00'],
    summaryTitles: ['Your gift', 'What your gift covers'],
    singleRows: [['Budsie', '$139.00'], ['Shipping & taxes · US', '$15.95'], ['Rounded up to the nearest $5', '$0.05']],
    explanation: 'rounded up to the nearest $5',
    upgradedRows: [
      ['2 × Budsie $139.00 each', '$278.00'],
      ['Popular upgrades', '$168.00'],
      ['Shipping & taxes · US', '$22.90'],
      ['Rounded up to the nearest $5', '$1.10']
    ],
    upgradedValue: '$470.00',
    canadaRows: [[2, 'Shipping & taxes · CA']] as [number, string][],
    pricedProducts: { faux_furs: mockProduct(3, 'faux_furs', 15, 10) },
    pricedSwitch: '+ $79.00',
    pricedLabel: 'Popular upgrades',
    pricedRow: '$158.00'
  }
};

describe.each(profileCases)('Gift card constructor page: valuation and currency: %s', (name, profile) => {
  const expected = brand[name];
  const productCount = profile.config.products.length;

  beforeEach(resetPageState);

  it('distinguishes loading, failed, unavailable and available shipping and tax rates', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const key = `${profile.shippingSku}:US`;
    const loaded = entries[key];
    Vue.set(entries, key, { status: 'loading' });
    const wrapper = await renderProductPage(profile);
    const summary = () => wrapper.find('.constructor-summary');
    expect(summary().text()).toContain('—');
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().find('._note').exists()).toBe(false);
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._step[aria-current=step]').text()).toContain(profile.stepOneTitle);
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, key, { status: 'failed' });
    await Vue.nextTick();
    expect(summary().text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().findAll('button')).toHaveLength(1);
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, key, { status: 'loaded', rates: { ...loaded.rates, prices: { ...loaded.rates.prices, 1: null } } });
    await Vue.nextTick();
    expect(summary().text()).toContain("Sorry, we currently don't ship to United States.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(summary().text()).toContain('$305.00');
    expect(summary().find('.constructor-preview').text()).toContain('$305.00');
    expect(rateCalls()).toHaveLength(productCount);
    wrapper.destroy();
  });

  it('converts the USD value and rows normally while preserving the USD preview', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const key = `${profile.otherProduct.shippingSku}:US`;
    const loaded = entries[key];
    Vue.set(entries, key, { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    const wrapper = await renderPage(profile);
    await chooseRadio(wrapper, 'product', profile.otherProduct.id);
    expect(summaryAmounts(wrapper)).toEqual(expected.otherConverted);
    for (const price of expected.otherShipping) expect(expected.shippingArea(wrapper)).toContain(price);
    expect(wrapper.text()).not.toContain('balance covers');
    expect((wrapper.vm as any).amount).toBe(15500);
    expect(rateCalls()).toHaveLength(productCount);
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
    const key = `${profile.shippingSku}:US`;
    const loaded = entries[key];
    Vue.set(entries, key, { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 10, shippingTaxRate: 0 } });
    const wrapper = await renderProductPage(profile);
    expect(summaryAmounts(wrapper)).toEqual(expected.rowsConverted);
    expect((wrapper.vm as any).amount).toBe(17000);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).toContain('€146.20');
    wrapper.destroy();
  });

  it('converts the aggregate of cent-precise upgrades', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, ...expected.centProducts };
    const wrapper = await renderProductPage(profile);
    expect(wrapper.findComponent({ name: expected.upgradesComponent }).text()).toContain(expected.centSwitchPrice);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(summaryAmounts(wrapper)).toEqual(expected.centAmounts);
    wrapper.destroy();
  });

  it('converts USD row totals independently and accepts normal one-cent display gaps', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const key = `${profile.otherProduct.shippingSku}:US`;
    const loaded = entries[key];
    Vue.set(entries, key, { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    mockGetters['currency/getCurrencyExchangeRate'] = 0.861;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const wrapper = await renderPage(profile);
    await chooseRadio(wrapper, 'product', profile.otherProduct.id);
    const rows = () => wrapper.find('.constructor-summary').findAll('._row');
    expect(summaryAmounts(wrapper)).toEqual(expected.otherGapsAmounts);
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
    const key = `${profile.shippingSku}:CA`;
    Vue.set(entries, key, { status: 'failed' });
    const wrapper = await renderProductPage(profile);
    expect(rateCalls()).toHaveLength(productCount);
    expect(rateCalls().map(call => call[1].sku)).toEqual(profile.config.products.map(product => product.shippingSku));
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'product', profile.otherProduct.id);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(rateCalls()).toHaveLength(productCount);
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(rateCalls()).toHaveLength(productCount * 2);
    await chooseRadio(wrapper, 'product', profile.productId);
    expect(wrapper.text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    await selectValue(wrapper, 'constructor-country', 'US');
    expect(rateCalls()).toHaveLength(productCount * 3);
    Vue.set(entries, key, { status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 99900, 2: 99900 } } });
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).not.toContain('999');
    Vue.set(entries, key, { status: 'failed' });
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(rateCalls()).toHaveLength(productCount * 4);
    expect(rateCalls()[productCount * 3][1]).toEqual({ sku: profile.shippingSku, countryId: 'CA' });
    wrapper.destroy();
  });

  it('shows aggregate upgrades and every summary amount in cents', async () => {
    const wrapper = await renderProductPage(profile);
    const upgradesSwitch = () => wrapper.find(expected.upgradesSwitch);
    expect(upgradesSwitch().text()).toContain(`+ ${expected.switchPrice}`);
    expect(upgradesSwitch().text()).not.toContain('each');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(upgradesSwitch().text()).toContain(`+ ${expected.switchPrice}.00 each`);
    expect(summaryAmounts(wrapper)).toEqual(expected.oneAmounts);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(summaryAmounts(wrapper)).toEqual(expected.upgradedAmounts);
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
    for (const title of expected.summaryTitles) expect(summary().text()).toContain(title);
    expect(wrapper.find('._heading').text()).toContain(profile.stepOneTitle);
    expect(rows()).toEqual(expected.singleRows);
    expect(summary().find('del').exists()).toBe(false);
    expect(summary().find('.-total').exists()).toBe(false);
    expect(summary().find('._value').text()).toContain('Gift card value');
    expect(summary().find('._value-amount').text()).toBe('$155.00');
    expect(summary().find('._explanation').text()).toContain(expected.explanation);
    expect(summary().find('._next').text()).toBe('Next: Personalize');
    expect(summary().find('._reassurance').text()).toBe('Arrives by email in minutes — or on the date you choose.');
    expect(wrapper.text()).not.toContain('balance covers');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(rows()).toEqual(expected.upgradedRows);
    expect(summary().find('._value-amount').text()).toBe(expected.upgradedValue);
    await selectValue(wrapper, 'constructor-country', 'CA');
    for (const [index, label] of expected.canadaRows) expect(rows()[index][0]).toBe(label);
    await chooseRadio(wrapper, 'product', profile.productId);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Personalize & send');
    wrapper.destroy();
  });

  it('shows current catalog prices on upgrades without struck regular prices', async () => {
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, ...expected.pricedProducts };
    const wrapper = await renderProductPage(profile);
    const upgrades = wrapper.findComponent({ name: expected.upgradesComponent });
    expect(upgrades.find('._switch-price').text()).toBe(expected.pricedSwitch);
    expect(upgrades.find('del').exists()).toBe(false);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    const upgradeRow = wrapper.find('.constructor-summary').findAll('._row').at(1);
    expect(upgradeRow.find('._row-label').text()).toContain(expected.pricedLabel);
    expect(upgradeRow.find('._row-price').text()).toBe(expected.pricedRow);
    wrapper.destroy();
  });

  it('converts displayed amounts but not the preview or submitted USD amount, and retains input after rejection', async () => {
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
    mockDispatch.mockImplementation((action: string) =>
      action === 'cart/addItem' ? Promise.reject(new Error('rejected')) : Promise.resolve({})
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
              ...profile.memorialAttributes,
              budsies_gift_card_builder_choices: expect.any(Object)
            }
          }
        })
      })
    );
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', expect.objectContaining({ type: 'danger' }));
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect(mockPush).not.toHaveBeenCalled();
    wrapper.destroy();
  });
});
