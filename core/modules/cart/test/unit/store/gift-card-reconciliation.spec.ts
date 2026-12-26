import productChecksum from '../../../helpers/productChecksum';
import productsEquals from '../../../helpers/productsEquals';
import mergeActions from '../../../store/actions/mergeActions';
import mutations from '../../../store/mutations';
import * as types from '../../../store/mutation-types';

jest.mock('src/modules/customization-system', () => ({ isEmailCustomization: () => false, isFileUploadValue: () => false }));
jest.mock('src/modules/shared', () => ({ getProductOptions: jest.requireActual('src/modules/shared/helpers/get-product-options.function').getProductOptions }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { info: () => () => {}, warn: () => () => {}, log: () => () => {}, debug: () => () => {} } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({ CartService: {} }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  productsEquals: jest.requireActual('../../../helpers/productsEquals').default,
  createDiffLog: () => ({ isEmpty: () => true }),
  notifications: {}, createCartItemForUpdate: jest.fn()
}));
jest.mock('../../../hooks', () => ({ cartHooksExecutors: {} }));
jest.mock('../../../helpers/update-client-item-product-data.function', () => ({ updateClientItemProductData: jest.fn() }));
jest.mock('config', () => ({ cart: {} }));

const options = (overrides = {}) => ({
  am_giftcard_amount: 0, am_giftcard_amount_custom: 468.9, am_giftcard_image: 4, am_giftcard_type: 1,
  am_giftcard_recipient_name: 'Alex', am_giftcard_recipient_email: 'alex@example.com', am_giftcard_sender_name: 'Sam',
  is_date_delivery: 1, am_giftcard_date_delivery_timezone: 'America/New_York',
  am_giftcard_date_delivery: '12/25/2026', ...overrides
});
const budsies = { product_sku: 'CustomBudsie1_bundle', quantity: 2, upgrade_codes: ['faux_furs'], shipping_country: 'US' };
const selfie = { product_sku: 'CustomSelfie_bundle', quantity: 1, upgrade_codes: [], shipping_country: 'US' };
const deliveryOnly = { email_to: 'buyer' };
const excluded = { ...budsies, upgrade_codes: [], email_to: 'recipient', include_shipping_and_tax: false };
const card = (extra = {}, choices: Record<string, unknown> | null = budsies, answer?: string) => ({
  sku: 'am_gift_card',
  qty: 1,
  product_option: { extension_attributes: {
    am_giftcard_options: options(extra),
    ...(choices && { budsies_gift_card_builder_choices: choices }),
    budsies_gift_card_memorial_answer: answer
  } }
});

describe('gift card first sync', () => {
  it('updates the matching unsynced line with returned options without changing another card', async () => {
    const first = card();
    const other = card({}, selfie);
    const state: any = { failedImportItemIds: [], cartItems: [{ ...first, checksum: productChecksum(first as any) }, { ...other, checksum: productChecksum(other as any) }] };
    const returned = { ...card({ is_date_delivery: undefined, am_giftcard_amount: '0', am_giftcard_amount_custom: '468.9000', am_giftcard_date_delivery: 'December 25, 2026', am_giftcard_date_delivery_timezone: 'US/Eastern' }), item_id: 50, quote_id: 20, product_type: 'amgiftcard' };
    const dispatch = jest.fn(async (name: string, payload: any) => {
      if (name === 'synchronizeServerItem') return { isEmpty: () => true };
      if (name === 'updateItem') return (mutations as any)[types.CART_UPD_ITEM_PROPS](state, payload);
    });
    await (mergeActions as any).mergeClientItem({ dispatch, state }, { clientItem: state.cartItems[0], serverItems: [returned], forceClientState: false, dryRun: false });
    expect(state.cartItems).toHaveLength(2);
    expect(state.cartItems[0].server_item_id).toBe(50);
    expect(state.cartItems[1].server_item_id).toBeUndefined();
    expect(productsEquals(state.cartItems[0], returned as any)).toBe(true);
    expect(productsEquals(state.cartItems[1], returned as any)).toBe(false);
  });

  it('reconciles an accepted server response before the local item has an id', async () => {
    const first = card();
    const other = card({ is_date_delivery: 0, am_giftcard_date_delivery: '' }, selfie);
    const state: any = { failedImportItemIds: [], cartItems: [{ ...first, checksum: productChecksum(first as any) }, { ...other, checksum: productChecksum(other as any) }] };
    const returned = { ...card({ is_date_delivery: undefined, am_giftcard_amount_custom: '468.90', am_giftcard_date_delivery: '2026-12-25 05:00:00' }), item_id: 50, quote_id: 20, product_type: 'amgiftcard' };
    const dispatch = jest.fn(async (name: string, payload: any) => {
      if (name === 'updateItem') return (mutations as any)[types.CART_UPD_ITEM_PROPS](state, payload);
    });
    await (mergeActions as any).updateClientItem({ dispatch }, { clientItem: state.cartItems[0], serverItem: returned });
    expect(state.cartItems).toHaveLength(2);
    expect(state.cartItems[0].server_item_id).toBe(50);
    expect(state.cartItems[1].server_item_id).toBeUndefined();
    expect(productsEquals(state.cartItems[0], returned as any)).toBe(true);
    expect(productsEquals(state.cartItems[1], returned as any)).toBe(false);
  });

  it.each([['amount-only', null], ['calculated', budsies], ['delivery-only', deliveryOnly], ['excluded', excluded]] as const)('matches each %s memorial answer to its own returned line without a duplicate add', async (_, builder) => {
    const answers = ['yes', 'no', 'unanswered'];
    const sent = answers.map(answer => card({}, builder, answer));
    const state: any = { failedImportItemIds: [], cartItems: sent.map(item => ({ ...item, checksum: productChecksum(item as any) })) };
    const returned = (answer: string, id: number) => ({
      ...card({ is_date_delivery: undefined, am_giftcard_amount_custom: '468.9000', am_giftcard_date_delivery: '2026-12-25 05:00:00' }, builder, answer),
      item_id: id, quote_id: 20, product_type: 'amgiftcard'
    });
    const serverItems = answers.map((answer, index) => returned(answer, 50 + index));
    if (!builder) {
      for (const item of [...sent, ...serverItems]) {
        expect(item.product_option.extension_attributes).not.toHaveProperty('budsies_gift_card_builder_choices');
      }
    }
    const dispatch = jest.fn(async (name: string, payload: any) => {
      if (name === 'synchronizeServerItem') return { isEmpty: () => true };
      if (name === 'updateItem') return (mutations as any)[types.CART_UPD_ITEM_PROPS](state, payload);
    });

    for (const clientItem of [...state.cartItems]) {
      await (mergeActions as any).mergeClientItem({ dispatch, state }, { clientItem, serverItems, forceClientState: false, dryRun: false });
    }

    expect(state.cartItems.map((item: any) => item.server_item_id)).toEqual([50, 51, 52]);
    expect(dispatch.mock.calls.filter(([name]) => name === 'addItem' || name === 'sync')).toHaveLength(0);
    serverItems.forEach((item, index) => expect(productsEquals(state.cartItems[index], item as any)).toBe(true));
  });
});
