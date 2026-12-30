import createCartItemForUpdate from '@vue-storefront/core/modules/cart/helpers/createCartItemForUpdate';

jest.mock('config', () => ({ cart: {} }));
jest.mock('src/modules/customization-system', () => ({ getCartItemExtensionAttributes: () => undefined }));
jest.mock('src/modules/shared', () => ({
  getProductOptions: jest.requireActual('src/modules/shared/helpers/get-product-options.function').getProductOptions
}));

const returnedOptions = {
  am_giftcard_amount: 468.9,
  am_giftcard_amount_custom: 0,
  am_giftcard_image: 4,
  am_giftcard_type: 1,
  am_giftcard_recipient_name: 'Alex',
  am_giftcard_recipient_email: 'alex@example.com',
  am_giftcard_sender_name: 'Sam',
  am_giftcard_date_delivery: '2026-12-25 12:00:00',
  am_giftcard_date_delivery_timezone: 'America/New_York'
};

const choices = {
  product_sku: 'CustomBudsie1_bundle',
  quantity: 2,
  upgrade_codes: ['faux_furs', 'sneak_peek'],
  shipping_country: 'US'
};

const giftCard = (extra = {}, answer?: string, builder: typeof choices | null = choices) => ({
  sku: 'am_gift_card',
  qty: 2,
  product_option: {
    extension_attributes: {
      am_giftcard_options: returnedOptions,
      ...(builder && { budsies_gift_card_builder_choices: builder }),
      budsies_gift_card_memorial_answer: answer
    }
  },
  ...extra
} as any);

describe('gift card cart line update', () => {
  it('updates an existing line by quantity without resubmitting the options Magento returned', () => {
    const update: any = createCartItemForUpdate(giftCard(), { itemId: 50, qty: 2 });

    expect(update.qty).toBe(2);
    expect(update.item_id).toBe(50);
    expect(update.product_option.extension_attributes.am_giftcard_options).toBeUndefined();
    expect(update.product_option.extension_attributes.budsies_gift_card_builder_choices).toBeUndefined();
  });

  it('sends the gift card options and builder choices when the line is added for the first time', () => {
    const update: any = createCartItemForUpdate(giftCard(), { qty: 2 });

    expect(update).not.toHaveProperty('item_id');
    expect(update.product_option.extension_attributes.am_giftcard_options).toEqual(returnedOptions);
    expect(update.product_option.extension_attributes.budsies_gift_card_builder_choices).toEqual(choices);
  });

  it.each([['yes'], ['no'], ['unanswered']])('keeps the %s answer on a first add and drops it from a quantity-only update', (answer) => {
    for (const builder of [choices, null]) {
      const added: any = createCartItemForUpdate(giftCard({}, answer, builder), { qty: 2 });
      expect(added.product_option.extension_attributes.am_giftcard_options).toEqual(returnedOptions);
      expect(added.product_option.extension_attributes.budsies_gift_card_builder_choices).toEqual(builder ?? undefined);
      expect(added.product_option.extension_attributes.budsies_gift_card_memorial_answer).toBe(answer);

      const updated: any = createCartItemForUpdate(giftCard({}, answer, builder), { itemId: 50, qty: 3 });
      expect(updated.product_option.extension_attributes.budsies_gift_card_memorial_answer).toBeUndefined();
      expect(updated.product_option.extension_attributes.am_giftcard_options).toBeUndefined();
      expect(updated.qty).toBe(3);
    }
  });
});
