import CartItem from '@vue-storefront/core/modules/cart/types/CartItem'
import productChecksum from './../../../helpers/productChecksum';
import productsEquals from './../../../helpers/productsEquals';

jest.mock('src/modules/customization-system', () => ({
  isEmailCustomization: () => false,
  isFileUploadValue: () => false
}));

const configurableProduct: CartItem = {
  product_option: {
    extension_attributes: {
      configurable_item_options: [
        { option_id: '93', option_value: '53' },
        { option_id: '142', option_value: '169' }
      ]
    }
  }
} as any as CartItem;

const bundleProduct: CartItem = {
  product_option: {
    extension_attributes: {
      bundle_options: [
        { option_id: '1', option_qty: '1', option_selections: [ '2' ] },
        { option_id: '2', option_qty: '1', option_selections: [ '4' ] },
        { option_id: '3', option_qty: '1', option_selections: [ '5' ] },
        { option_id: '4', option_qty: '1', option_selections: [ '8' ] }
      ]
    }
  }
} as any as CartItem;

describe('Cart productChecksum', () => {
  const giftCard = (overrides = {}) => ({
    product_option: { extension_attributes: { am_giftcard_options: {
      am_giftcard_amount: 0, am_giftcard_amount_custom: 468.9,
      am_giftcard_image: 4, am_giftcard_type: 1, ...overrides
    } } }
  } as unknown as CartItem);

  it('normalizes returned amounts and scheduled identity without parsing dates', () => {
    const sent = giftCard({ is_date_delivery: 1, am_giftcard_date_delivery: '12/25/2026', am_giftcard_date_delivery_timezone: 'America/New_York', am_giftcard_covers: 'Covers one Budsie.' });
    const returned = giftCard({ am_giftcard_amount: '0', am_giftcard_amount_custom: '468.9000', am_giftcard_date_delivery: '2026-12-25 00:00:00', am_giftcard_date_delivery_timezone: 'America/New_York', am_giftcard_covers: 'Covers one Budsie.' });
    expect(productChecksum(sent)).toBe(productChecksum(returned));
    expect(productChecksum(sent)).not.toBe(productChecksum(giftCard()));
    expect(productChecksum(sent)).not.toBe(productChecksum(giftCard({ is_date_delivery: 1, am_giftcard_date_delivery_timezone: 'Europe/London', am_giftcard_covers: 'Covers one Budsie.' })));
    expect(productChecksum(sent)).not.toBe(productChecksum(giftCard({ is_date_delivery: 1, am_giftcard_date_delivery_timezone: 'America/New_York', am_giftcard_covers: 'Other coverage.' })));
  });

  it('retains legacy identity for disabled scheduling and empty coverage', () => {
    expect(productChecksum(giftCard())).toBe(productChecksum(giftCard({ is_date_delivery: '0', am_giftcard_date_delivery: '', am_giftcard_date_delivery_timezone: 'Europe/London', am_giftcard_covers: '', am_giftcard_amount_custom: '468.90' })));
    expect(productsEquals(giftCard(), giftCard({ am_giftcard_amount_custom: '468.9000' }))).toBe(true);
    expect(productsEquals(giftCard(), giftCard({ is_date_delivery: true }))).toBe(false);
    expect(productChecksum(giftCard({ am_giftcard_amount_custom: 100 }))).toBe('4565a146e1327001e436dc4d32fddbacb73792b37d90a70ac72ba0c7');
  });
  it('recognizes enabled flags and any nonempty date as scheduled without hashing the date', () => {
    const zone = { am_giftcard_date_delivery_timezone: 'America/New_York' };
    const scheduled = productChecksum(giftCard({ ...zone, is_date_delivery: true }));
    expect(productChecksum(giftCard({ ...zone, is_date_delivery: 1 }))).toBe(scheduled);
    expect(productChecksum(giftCard({ ...zone, is_date_delivery: '1' }))).toBe(scheduled);
    expect(productChecksum(giftCard({ ...zone, is_date_delivery: '0', am_giftcard_date_delivery: 'any nonempty date' }))).toBe(scheduled);
    expect(productChecksum(giftCard({ ...zone, is_date_delivery: 0 }))).toBe(productChecksum(giftCard()));
  });
  it('returns checksum for bundle product', async () => {
    expect(productChecksum(bundleProduct)).toBe('3e183f026489207a9cd535d20f141e07ddfea729af58a9088b82612f');
  });

  it('returns checksum for configurable product', async () => {
    expect(productChecksum(configurableProduct)).toBe('357e8f9f8918873f12ed993c3073ddd3e8980c933034b5e2fdab10b6');
  });
});
