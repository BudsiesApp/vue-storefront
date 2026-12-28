import { createCartHarness, createServerItem } from '@vue-storefront/core/modules/cart/test/unit/fixtures/cart-harness';

import { BudsiesModule } from '../../index';

jest.mock('uuid', () => ({ v4: jest.fn() }));
jest.mock('../../components/BaseImage.vue', () => ({}));
jest.mock('../../components/ProductStructuredData.vue', () => ({}));

describe('cart items for an ordered plushie', () => {
  beforeAll(() => {
    BudsiesModule({ store: { registerModule: jest.fn() } } as any);
  });

  it('are recognized without product details, unlike custom products', async () => {
    const cart = createCartHarness();
    cart.catalog.charge = { sku: 'charge', name: 'Charge', type_id: 'bundle', is_alteration_product: true };
    cart.magentoItems = [
      createServerItem(1, 'charge', { product_type: 'bundle', extension_attributes: { plushie_id: 5 } }),
      createServerItem(2, 'bundle', { product_type: 'bundle', extension_attributes: { plushie_id: 6, flow: 'customize-now' } }),
      // Magento can hold an empty flow for a plushie created before the field existed
      createServerItem(3, 'other', { product_type: 'bundle', extension_attributes: { plushie_id: 7, flow: '' } }),
      createServerItem(4, 'simple', { extension_attributes: { is_virtual_item: false } })
    ];
    const marks = () => cart.cartItems().map(item => Boolean(item.is_alteration_product));

    cart.isSearchDown = true;
    await cart.pull();
    expect(marks()).toEqual([true, false, false, false]);

    cart.isSearchDown = false;
    await cart.changeQuantity('simple', 2);
    expect(cart.cartItems()[0].name).toBe('Charge');
    expect(marks()).toEqual([true, false, false, false]);
  });
});
