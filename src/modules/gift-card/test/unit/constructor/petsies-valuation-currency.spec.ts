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

  it('distinguishes loading, failed, unavailable and available shipping and tax rates', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleForeversDog_small:US'];
    Vue.set(entries, 'simpleForeversDog_small:US', { status: 'loading' });
    const wrapper = await renderProductPage(profile);
    const summary = () => wrapper.find('.constructor-summary');
    expect(summary().text()).toContain('—');
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().find('._note').exists()).toBe(false);
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._step[aria-current=step]').text()).toContain('Build your gift card');
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, 'simpleForeversDog_small:US', { status: 'failed' });
    await Vue.nextTick();
    expect(summary().text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().findAll('button')).toHaveLength(1);
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, 'simpleForeversDog_small:US', { status: 'loaded', rates: { ...loaded.rates, prices: { ...loaded.rates.prices, 1: null } } });
    await Vue.nextTick();
    expect(summary().text()).toContain("Sorry, we currently don't ship to United States.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(summary().text()).toContain('$305.00');
    expect(summary().find('.constructor-preview').text()).toContain('$305.00');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(8);
    wrapper.destroy();
  });

  it('converts the USD value and rows normally while preserving the USD preview', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simplePetsiesHuggables:US'];
    Vue.set(entries, 'simplePetsiesHuggables:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    const wrapper = await renderPage(profile);
    await chooseRadio(wrapper, 'product', 'huggables');
    expect(summaryAmounts(wrapper)).toEqual(['€111.76', '€5.98', '€13.84', '€133.30']);
    expect(wrapper.findAll('._shipping-row ._shipping-price').wrappers.map(price => price.text())).toEqual(['€5.98', '€13.84']);
    expect(wrapper.text()).not.toContain('balance covers');
    expect((wrapper.vm as any).amount).toBe(15500);
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(8);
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
    const loaded = entries['simpleForeversDog_small:US'];
    Vue.set(entries, 'simpleForeversDog_small:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 10, shippingTaxRate: 0 } });
    const wrapper = await renderProductPage(profile);
    expect(summaryAmounts(wrapper)).toEqual(['€118.18', '€13.56', '€11.82', '€144.53']);
    expect((wrapper.vm as any).amount).toBe(17000);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).toContain('€146.20');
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

  it('converts the aggregate of cent-precise upgrades', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      sneak_peek: mockProduct(40, 'sneak_peek', 69.01)
    };
    const wrapper = await renderProductPage(profile);
    expect(wrapper.findComponent({ name: 'ConstructorUpgrades' }).text()).toContain('+ €59.35');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(summaryAmounts(wrapper)).toEqual(['€239.08', '€118.70', '€19.69', '€0.00', '€378.40']);
    wrapper.destroy();
  });

  it('converts USD row totals independently and accepts normal one-cent display gaps', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simplePetsiesHuggables:US'];
    Vue.set(entries, 'simplePetsiesHuggables:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    mockGetters['currency/getCurrencyExchangeRate'] = 0.861;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const wrapper = await renderPage(profile);
    await chooseRadio(wrapper, 'product', 'huggables');
    const rows = () => wrapper.find('.constructor-summary').findAll('._row');
    expect(summaryAmounts(wrapper)).toEqual(['€111.89', '€5.98', '€13.85', '€133.45']);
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
    Vue.set(entries, 'simpleForeversDog_small:CA', { status: 'failed' });
    const wrapper = await renderProductPage(profile);
    const calls = () => mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates');
    expect(calls()).toHaveLength(8);
    expect(calls().map(call => call[1].sku)).toEqual([
      'simpleForeversDog_small', 'simpleForeversDog_medium', 'simpleForeversDog_large', 'simplePetsiesHuggables',
      'simpleGolfHeadCoversDog', 'pajamas_plaid', 'simplePillow_large', 'cutOutBlankets_no_background'
    ]);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'product', 'huggables');
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(calls()).toHaveLength(8);
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(calls()).toHaveLength(16);
    await chooseRadio(wrapper, 'product', 'forevers_10');
    expect(wrapper.text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    await selectValue(wrapper, 'constructor-country', 'US');
    expect(calls()).toHaveLength(24);
    Vue.set(entries, 'simpleForeversDog_small:CA', { status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 99900, 2: 99900 } } });
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).not.toContain('999');
    Vue.set(entries, 'simpleForeversDog_small:CA', { status: 'failed' });
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(calls()).toHaveLength(32);
    expect(calls()[24][1]).toEqual({ sku: 'simpleForeversDog_small', countryId: 'CA' });
    wrapper.destroy();
  });

  it('shows aggregate upgrades and every summary amount in cents', async () => {
    const wrapper = await renderProductPage(profile);
    const upgradesSwitch = () => wrapper.find('.constructor-upgrades ._upgrade');
    expect(upgradesSwitch().text()).toContain('+ $69');
    expect(upgradesSwitch().text()).not.toContain('each');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(upgradesSwitch().text()).toContain('+ $69.00 each');
    expect(summaryAmounts(wrapper)).toEqual(['$278.00', '$22.90', '$0.00', '$305.00']);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(summaryAmounts(wrapper)).toEqual(['$278.00', '$138.00', '$22.90', '$0.00', '$440.00']);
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
    expect(summary().text()).toContain('Your gift card');
    expect(summary().text()).toContain('How we calculated your gift card');
    expect(wrapper.find('._heading').text()).toContain('Build your gift card');
    expect(rows()).toEqual([
      ['Forevers 10"', '$139.00'],
      ['Shipping · US', '$15.95'],
      ['Estimated taxes · US', '$0.00']
    ]);
    expect(summary().find('del').exists()).toBe(false);
    expect(summary().find('.-total').exists()).toBe(false);
    expect(summary().find('._value').text()).toContain('Gift card value');
    expect(summary().find('._value-amount').text()).toBe('$155.00');
    expect(summary().find('._explanation').text()).toBe('We add up the product cost, selected upgrades, shipping & tax, then round up to the nearest $5. Your friend can spend the full amount on anything at mypetsies.com.');
    expect(summary().find('._next').text()).toBe('Next: Personalize');
    expect(summary().find('._reassurance').text()).toBe('Arrives by email in minutes — or on the date you choose.');
    expect(wrapper.text()).not.toContain('balance covers');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(rows()).toEqual([
      ['2 × Forevers 10" $139.00 each', '$278.00'],
      ['Sneak Peek + Design Guarantee', '$138.00'],
      ['Shipping · US', '$22.90'],
      ['Estimated taxes · US', '$0.00']
    ]);
    expect(summary().find('._value-amount').text()).toBe('$440.00');
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(rows()[2][0]).toBe('Shipping · CA');
    expect(rows()[3][0]).toBe('Estimated taxes · CA');
    await chooseRadio(wrapper, 'product', 'forevers_10');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Personalize & send');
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

  it('shows current catalog prices on upgrades without struck regular prices', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      sneak_peek: mockProduct(40, 'sneak_peek', 69, 49)
    };
    const wrapper = await renderProductPage(profile);
    const upgrades = wrapper.findComponent({ name: 'ConstructorUpgrades' });
    expect(upgrades.find('._switch-price').text()).toBe('+ $49.00');
    expect(upgrades.find('del').exists()).toBe(false);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    const upgradeRow = wrapper.find('.constructor-summary').findAll('._row').at(1);
    expect(upgradeRow.find('._row-label').text()).toContain('Sneak Peek + Design Guarantee');
    expect(upgradeRow.find('._row-price').text()).toBe('$98.00');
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
                budsies_gift_card_memorial_answer: 'unanswered',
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
