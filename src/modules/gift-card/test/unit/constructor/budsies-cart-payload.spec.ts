import {
  mockDispatch,
  mockProduct,
  mockProducts,
  mockGetters,
  chooseRadio,
  renderProductPage,
  resetPageState,
  profiles
} from './constructor-fixtures';
import Vue from 'vue';

describe('Budsies Gift card constructor page: cart payload', () => {
  const profile = profiles[1];

  beforeEach(resetPageState);

  it('submits commission with its bundle SKU and no upgrades', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderProductPage(profile);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'product', 'commission');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes).toMatchObject({
      am_giftcard_options: { am_giftcard_amount: 0, am_giftcard_amount_custom: 320 },
      budsies_gift_card_builder_choices: { product_sku: 'specialtyCommission_bundle', quantity: 1, upgrade_codes: [], shipping_country: 'US' }
    });
    wrapper.destroy();
  });
});
