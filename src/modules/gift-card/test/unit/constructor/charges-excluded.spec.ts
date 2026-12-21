import Vue from 'vue';
import {
  mockDispatch,
  mockGetters,
  mockProducts,
  chooseRadio,
  flush,
  openDelivery,
  profileCases,
  renderAmountPage,
  renderProductPage,
  resetPageState
} from './constructor-fixtures';

type Page = Awaited<ReturnType<typeof renderAmountPage>>;

/** Adds the card to the cart from Delivery, sending it to the buyer, and returns the cart contract. */
async function addToCart (wrapper: Page) {
  mockDispatch.mockClear();
  await wrapper.find('[data-bar-action]').trigger('click');
  await flush();
  await Vue.nextTick();
  await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
  await wrapper.find('[data-submit]').trigger('click');
  await flush();
  const call = mockDispatch.mock.calls.find(([name]) => name === 'cart/addItem');
  return call[1].productToAdd.product_option.extension_attributes;
}

const chargesSwitch = (wrapper: Page) => wrapper.find('input[name=constructor-charges]');
const mini = (wrapper: Page) => wrapper.find('.constructor-mini-summary');

describe.each(profileCases)('Gift card constructor page: excluded shipping and tax: %s', (_name, profile) => {
  beforeEach(() => {
    resetPageState();
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
  });

  it('adds the same card as an equivalent Other amount, differing only in its saved estimate choices', async () => {
    const calculated = await renderProductPage(profile);
    await chargesSwitch(calculated).setChecked(false);
    await flush();
    const dollars = (calculated.vm as any).amount / 100;
    expect(dollars).toBeGreaterThan(0);
    const excluded = await addToCart(calculated);
    calculated.destroy();

    const other = await renderAmountPage(profile);
    await other.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    await other.find('#constructor-custom-amount').setValue(String(dollars));
    const equivalent = await addToCart(other);
    other.destroy();

    expect(excluded.am_giftcard_options).toEqual(equivalent.am_giftcard_options);
    expect(excluded.am_giftcard_options.am_giftcard_amount_custom).toBe(dollars);
    expect(equivalent.budsies_gift_card_builder_choices).toEqual({ email_to: 'buyer' });
    expect(excluded.budsies_gift_card_builder_choices).toMatchObject({ email_to: 'buyer', include_shipping_and_tax: false });
  });

  it('keeps the product, quantity and upgrades on the card with an explicit exclusion flag', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chargesSwitch(wrapper).setChecked(false);
    await flush();
    const attributes = await addToCart(wrapper);
    expect(attributes.budsies_gift_card_builder_choices).toEqual({
      product_sku: profile.builderSku,
      quantity: 2,
      upgrade_codes: profile.retainedUpgradeCodes,
      shipping_country: 'US',
      email_to: 'buyer',
      include_shipping_and_tax: false
    });
    wrapper.destroy();
  });

  it('records the recipient choice and the included flag when charges are included again', async () => {
    const wrapper = await renderProductPage(profile);
    const included = (wrapper.vm as any).amount;
    await chargesSwitch(wrapper).setChecked(false);
    await flush();
    expect((wrapper.vm as any).amount).not.toBe(included);
    await chargesSwitch(wrapper).setChecked(true);
    await flush();
    expect((wrapper.vm as any).amount).toBe(included);
    mockDispatch.mockClear();
    await wrapper.find('[data-bar-action]').trigger('click');
    await flush();
    await Vue.nextTick();
    await chooseRadio(wrapper, 'constructor-route', 'direct');
    await wrapper.find('#constructor-email').setValue('recipient@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await flush();
    const call = mockDispatch.mock.calls.find(([name]) => name === 'cart/addItem');
    expect(call[1].productToAdd.product_option.extension_attributes.budsies_gift_card_builder_choices).toMatchObject({
      product_sku: expect.any(String),
      quantity: 1,
      shipping_country: 'US',
      email_to: 'recipient',
      include_shipping_and_tax: true
    });
    wrapper.destroy();
  });

  it('keeps the breakdown on Delivery, with no destination rows and no rates required', async () => {
    const wrapper = await renderProductPage(profile);
    await chargesSwitch(wrapper).setChecked(false);
    await flush();
    await openDelivery(wrapper);
    expect(mini(wrapper).find('details').exists()).toBe(true);
    const labels = mini(wrapper).findAll('._row-label').wrappers.map(row => row.text());
    expect(labels).toHaveLength(1);
    expect(mini(wrapper).text()).toContain('Shipping & tax not included');
    expect(mini(wrapper).find('._recap strong').text()).toBe('Estimated from:');
    expect(mini(wrapper).text()).not.toContain('Only the amount is added to the cart');
    wrapper.destroy();
  });

  it('notes the rounding once when it increases the value, with charges included or excluded', async () => {
    const rounded = 'Rounded up to the nearest $5';
    const wrapper = await renderProductPage(profile);
    const notes = () => wrapper.findAll('._note').wrappers.filter(note => note.text() === rounded);
    expect(notes()).toHaveLength(0);
    expect(wrapper.find('.constructor-summary ._explanation').text()).toBe(rounded);
    expect(wrapper.find('.constructor-summary').findAll('._row-label').wrappers.map(row => row.text()).join(' ')).not.toMatch(/Rounded/);
    await chargesSwitch(wrapper).setChecked(false);
    await flush();
    expect(wrapper.find('.constructor-summary ._explanation').text()).toBe(rounded);
    await openDelivery(wrapper);
    expect(notes()).toHaveLength(1);
    await wrapper.find('[data-edit]').trigger('click');
    await chargesSwitch(wrapper).setChecked(true);
    await flush();
    await wrapper.find('[data-bar-action]').trigger('click');
    await flush();
    expect(notes()).toHaveLength(1);
    expect(wrapper.find('.constructor-mini-summary ._recap strong').text()).not.toBe('Estimated from:');
    wrapper.destroy();
  });

  it('shows no rounding note for an exact multiple, a preset or a custom amount', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const key = `${profile.shippingSku}:US`;
    Vue.set(entries, key, { status: 'loaded', rates: { ...entries[key].rates, goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: 1600 } } });
    const wrapper = await renderProductPage(profile);
    expect((wrapper.vm as any).amount).toBe(15500);
    expect(wrapper.find('.constructor-summary ._explanation').exists()).toBe(false);
    await openDelivery(wrapper);
    expect(wrapper.findAll('._note')).toHaveLength(0);
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    expect(wrapper.find('.constructor-summary').text()).not.toContain('Rounded');
    await chooseRadio(wrapper, 'product', profile.productId);
    await wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    await wrapper.find('#constructor-custom-amount').setValue('117');
    expect(wrapper.find('.constructor-summary').text()).not.toContain('Rounded');
    wrapper.destroy();
  });
});
