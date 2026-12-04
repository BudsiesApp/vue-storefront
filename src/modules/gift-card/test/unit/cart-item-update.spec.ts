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
  am_giftcard_covers: 'Covers two Budsies.',
  am_giftcard_date_delivery: '2026-12-25 12:00:00',
  am_giftcard_date_delivery_timezone: 'America/New_York'
};

const giftCard = (extra = {}) => ({
  sku: 'am_gift_card',
  qty: 2,
  product_option: { extension_attributes: { am_giftcard_options: returnedOptions } },
  ...extra
} as any);

describe('gift card cart line update', () => {
  it('updates an existing line by quantity without resubmitting the options Magento returned', () => {
    const update: any = createCartItemForUpdate(giftCard({ server_item_id: 50, server_cart_id: 20 }), undefined);

    expect(update.qty).toBe(2);
    expect(update.item_id).toBe(50);
    expect(update.quoteId).toBe(20);
    expect(update.product_option.extension_attributes).not.toHaveProperty('am_giftcard_options');
  });

  it('treats a line matched to a server item the same way', () => {
    const update: any = createCartItemForUpdate(giftCard(), { item_id: 50, quote_id: 20, qty: 1 }, false, true);

    expect(update.qty).toBe(3);
    expect(update.product_option.extension_attributes).not.toHaveProperty('am_giftcard_options');
  });

  it('sends the gift card options when the line is added for the first time', () => {
    const update: any = createCartItemForUpdate(giftCard(), undefined);

    expect(update.product_option.extension_attributes.am_giftcard_options).toEqual(returnedOptions);
  });
});
