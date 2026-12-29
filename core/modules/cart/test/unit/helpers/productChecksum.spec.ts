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
  const giftCard = (overrides = {}, choices?: any) => ({
    product_option: { extension_attributes: { am_giftcard_options: {
      am_giftcard_amount: 0, am_giftcard_amount_custom: 468.9,
      am_giftcard_image: 4, am_giftcard_type: 1, ...overrides
    }, budsies_gift_card_builder_choices: choices } }
  } as unknown as CartItem);
  const choices = (overrides = {}) => ({
    product_sku: 'CustomBudsie1_bundle', quantity: 2, upgrade_codes: ['faux_furs', 'sneak_peek'], shipping_country: 'US', ...overrides
  });

  it('treats a numeric customization value as the same string', () => {
    const customized = (value: unknown) => ({ extension_attributes: { customization_state: [{ customization_id: 'c', value }] } } as unknown as CartItem);
    expect(productChecksum(customized(5))).toBe(productChecksum(customized('5')));
    expect(productChecksum(customized(5))).not.toBe(productChecksum(customized('6')));
  });

  it('normalizes returned amounts and scheduled identity without parsing dates', () => {
    const sent = giftCard({ is_date_delivery: 1, am_giftcard_date_delivery: '12/25/2026', am_giftcard_date_delivery_timezone: 'America/New_York' }, choices());
    const returned = giftCard({ am_giftcard_amount: '0', am_giftcard_amount_custom: '468.9000', am_giftcard_date_delivery: '2026-12-25 00:00:00', am_giftcard_date_delivery_timezone: 'America/New_York' }, choices());
    expect(productChecksum(sent)).toBe(productChecksum(returned));
    expect(productChecksum(sent)).not.toBe(productChecksum(giftCard()));
    expect(productChecksum(sent)).toBe(productChecksum(giftCard({ is_date_delivery: 1, am_giftcard_date_delivery_timezone: 'Europe/London' }, choices())));
  });

  it('separates cards by the email choice and the shipping and tax flag, keeping older identity', () => {
    const legacy = productChecksum(giftCard({}, choices()));
    const buyer = choices({ email_to: 'buyer' });
    const recipient = choices({ email_to: 'recipient' });
    expect(productChecksum(giftCard({}, buyer))).not.toBe(productChecksum(giftCard({}, recipient)));
    expect(productChecksum(giftCard({}, buyer))).not.toBe(legacy);
    expect(productChecksum(giftCard({}, buyer))).toBe(productChecksum(giftCard({}, { ...buyer })));

    const included = choices({ email_to: 'buyer', include_shipping_and_tax: true });
    const excluded = choices({ email_to: 'buyer', include_shipping_and_tax: false });
    expect(productChecksum(giftCard({}, included))).not.toBe(productChecksum(giftCard({}, excluded)));
    expect(productChecksum(giftCard({}, excluded))).not.toBe(productChecksum(giftCard({}, buyer)));

    const deliveryOnly = (emailTo: string) => ({ email_to: emailTo });
    expect(productChecksum(giftCard({}, deliveryOnly('buyer')))).not.toBe(productChecksum(giftCard({}, deliveryOnly('recipient'))));
    expect(productChecksum(giftCard({}, deliveryOnly('buyer')))).not.toBe(productChecksum(giftCard()));
    expect(productChecksum(giftCard({}, deliveryOnly('buyer')))).not.toBe(productChecksum(giftCard({}, buyer)));
  });

  it('separates cards by every builder choice and the upgrade order', () => {
    const base = productChecksum(giftCard({}, choices()));
    expect(productChecksum(giftCard({}, choices()))).toBe(base);
    expect(productChecksum(giftCard({}, choices({ product_sku: 'CustomSelfie_bundle' })))).not.toBe(base);
    expect(productChecksum(giftCard({}, choices({ quantity: 3 })))).not.toBe(base);
    expect(productChecksum(giftCard({}, choices({ upgrade_codes: ['faux_furs'] })))).not.toBe(base);
    expect(productChecksum(giftCard({}, choices({ upgrade_codes: ['sneak_peek', 'faux_furs'] })))).not.toBe(base);
    expect(productChecksum(giftCard({}, choices({ upgrade_codes: [] })))).not.toBe(base);
    expect(productChecksum(giftCard({}, choices({ shipping_country: 'CA' })))).not.toBe(base);
    expect(productChecksum(giftCard({}, choices()))).not.toBe(productChecksum(giftCard()));
  });

  it('keeps a card saved without an upgrade list apart from one saved with an empty list', () => {
    const { upgrade_codes: omitted, ...withoutList } = choices({ email_to: 'buyer', include_shipping_and_tax: false });
    const withEmptyList = choices({ upgrade_codes: [], email_to: 'buyer', include_shipping_and_tax: false });
    const first = { ...giftCard({}, withoutList), server_item_id: 1 } as any;
    const second = { ...giftCard({}, withEmptyList), server_item_id: 2 } as any;

    expect(productChecksum(first)).not.toBe(productChecksum(second));
    expect(productsEquals(first, second)).toBe(false);
  });

  it('separates otherwise identical cards by memorial answer and keeps legacy identity without one', () => {
    const answered = (answer?: string, builder?: any) => {
      const item: any = giftCard({}, builder);
      item.product_option.extension_attributes.budsies_gift_card_memorial_answer = answer;
      return item as CartItem;
    };
    for (const builder of [undefined, choices(), choices({ upgrade_codes: [] })]) {
      const sums = ['yes', 'no', 'unanswered', undefined].map(answer => productChecksum(answered(answer, builder)));
      expect(new Set(sums).size).toBe(4);
      expect(sums[3]).toBe(productChecksum(giftCard({}, builder)));
      expect(productsEquals(answered('yes', builder), answered('yes', builder))).toBe(true);
      expect(productsEquals(answered('yes', builder), answered('no', builder))).toBe(false);
    }
  });

  it('retains legacy identity for disabled scheduling and cards without choices', () => {
    expect(productChecksum(giftCard())).toBe(productChecksum(giftCard({ is_date_delivery: '0', am_giftcard_date_delivery: '', am_giftcard_date_delivery_timezone: 'Europe/London', am_giftcard_amount_custom: '468.90' })));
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
  it('merges scheduled amount and commission cards despite different dates and zones', () => {
    const commission = choices({ product_sku: 'specialtyCommission_bundle', quantity: 5, upgrade_codes: [], shipping_country: 'GB' });
    for (const builder of [undefined, commission]) {
      const first = giftCard({ am_giftcard_amount_custom: 150, is_date_delivery: 1, am_giftcard_date_delivery: '2026-12-25', am_giftcard_date_delivery_timezone: 'America/New_York' }, builder);
      const second = giftCard({ am_giftcard_amount_custom: '150.0000', am_giftcard_date_delivery: 'January 2, 2027', am_giftcard_date_delivery_timezone: 'Europe/London' }, builder);
      expect(productsEquals(first, second)).toBe(true);
      expect(productChecksum(first)).toBe(productChecksum(second));
    }
  });
  it('returns checksum for bundle product', async () => {
    expect(productChecksum(bundleProduct)).toBe('3e183f026489207a9cd535d20f141e07ddfea729af58a9088b82612f');
  });

  it('returns checksum for configurable product', async () => {
    expect(productChecksum(configurableProduct)).toBe('357e8f9f8918873f12ed993c3073ddd3e8980c933034b5e2fdab10b6');
  });
});
