import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import Checkout from '@vue-storefront/core/pages/Checkout';
import { CartService } from '@vue-storefront/core/data-resolver';
import { cartStore } from '@vue-storefront/core/modules/cart/store';
import cartGetters from '@vue-storefront/core/modules/cart/store/getters';
import cartMutations from '@vue-storefront/core/modules/cart/store/mutations';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import * as types from '@vue-storefront/core/modules/cart/store/mutation-types';
jest.mock('@vue-storefront/core/app', () => ({ router: {} }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (s: string) => s } }));
jest.mock('config', () => ({ cart: { synchronize_totals: true }, queues: {} }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: {} }));
jest.mock('vue-offline/mixin', () => ({}));
jest.mock('@vue-storefront/core/mixins/composite', () => ({}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ currentStoreView: () => ({ i18n: { defaultCountry: 'US' } }), localizedRoute: (s: string) => s }));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  onlineHelper: { isOnline: true }
}));
jest.mock('@vue-storefront/core/request-services', () => ({ setServerRedirect: jest.fn() }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {}, debug: () => () => {}, info: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/checkout', () => ({ CHECKOUT_UPDATE_SUCCESS_ORDER_DATA_MUTATION: 'checkout/success' }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { get: jest.fn() } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({ CartService: { getItems: jest.fn(), updateItem: jest.fn(), applyCoupon: jest.fn(), getTotals: jest.fn() } }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  calculateTotals: () => [],
  createOrderData: () => ({ country: 'US' }), createShippingInfoData: () => ({}), getAvailableShippingMethod: () => undefined,
  prepareShippingInfoForUpdateTotals: jest.requireActual('@vue-storefront/core/modules/cart/helpers/prepareShippingInfoForUpdateTotals').default
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/productsEquals', () => ({ __esModule: true, default: (a, b) => a.sku === b.sku }));
jest.mock('@vue-storefront/core/modules/cart/helpers/productChecksum', () => ({ __esModule: true, default: () => 'checksum' }));
jest.mock('src/modules/shared', () => ({
  CartEvents: jest.requireActual('src/modules/shared/types/cart-events').default,
  getProductOptions: () => ({ extension_attributes: {} })
}));
jest.mock('src/modules/customization-system', () => ({ getCartItemExtensionAttributes: () => undefined }));

Vue.use(Vuex);
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

function deferred () {
  let resolveDeferred!: () => void;
  let rejectDeferred!: (error: Error) => void;
  const promise = new Promise<void>((resolve, reject) => { resolveDeferred = resolve; rejectDeferred = reject; });
  return { promise, resolve: resolveDeferred, reject: rejectDeferred };
}

function mountCheckout ({ quantity, pendingCoupon, hasTotals, failRefresh, success, hasOrder, prepare }: {
  quantity?: number, pendingCoupon?: boolean, hasTotals?: boolean, failRefresh?: boolean, success?: string, hasOrder?: boolean,
  // Runs before the checkout page is mounted
  prepare?: (store: Store<any>) => void
} = {}) {
  const payment = deferred();
  const startup = deferred();
  const order: string[] = [];
  let serverQuantity = 1;
  const item = { sku: 'one', qty: 1, server_item_id: 7, product_option: { extension_attributes: {} } };
  const push = jest.fn();
  jest.mocked(CartService.getItems).mockImplementation(async () => {
    order.push('read cart');
    return { resultCode: 200, result: [{ sku: 'one', item_id: 7, qty: serverQuantity, quote_id: 'quote' }] } as any;
  });
  jest.mocked(CartService.updateItem).mockImplementation(async (_, cartItem) => {
    order.push('write quantity');
    serverQuantity = cartItem.qty;
    return { resultCode: 200, result: { sku: 'one', item_id: 7, qty: cartItem.qty, quote_id: 'quote' } } as any;
  });
  jest.mocked(CartService.applyCoupon).mockImplementation(async () => {
    order.push('apply coupon');
    return { resultCode: 200, result: true } as any;
  });
  jest.mocked(CartService.getTotals).mockImplementation(async () => {
    order.push('totals');
    if (failRefresh) throw new Error('totals unavailable');
    return { resultCode: 200, result: { base_grand_total: serverQuantity * 10, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: serverQuantity * 10, base_discount_amount: 0, quote_currency_code: 'USD', items: [{ item_id: 7, qty: serverQuantity }] } } as any;
  });
  const store = new Store<any>({ modules: {
    checkout: {
      namespaced: true,
      state: { shippingDetails: {}, paymentDetails: {} },
      getters: {
        getSuccessOrderData: () => hasOrder ? { order: {} } : undefined, getShippingDetails: state => state.shippingDetails,
        getPaymentDetails: state => state.paymentDetails, getShippingMethods: () => [], getPaymentMethods: () => []
      },
      actions: {
        setModifiedAt: () => {},
        updatePropValue: () => {},
        updatePaymentDetails: () => { order.push('payment details'); return payment.promise; }
      }
    },
    notification: { namespaced: true, actions: { spawnNotification: () => {} } },
    product: { namespaced: true, getters: { getProductBySkuDictionary: () => ({}) }, actions: { findProducts: () => ({ items: [{ sku: 'one' }] }) } },
    cart: {
      namespaced: true,
      state: {
        ...(cartStore.state as () => any)(),
        cartItems: quantity === 0 ? [] : [item], cartServerToken: 'quote',
        pendingCouponCode: pendingCoupon ? 'SAVE' : null, startupPromise: startup.promise,
        platformTotals: hasTotals ? { base_grand_total: 10 } : null,
        cartServerLastTotalsSyncDate: hasTotals ? 1 : 0
      },
      getters: cartStore.getters,
      mutations: cartMutations,
      actions: {
        ...(cartStore.actions as any),
        pullMethods: () => { order.push('methods'); }
      }
    }
  } });
  if (quantity && quantity > 1) store.dispatch('cart/updateQuantity', { product: item, qty: quantity });
  prepare?.(store);
  const notifyEmptyCart = jest.fn();
  const page = new Vue({
    extends: Checkout,
    store,
    props: { success: { type: String, default: undefined } },
    propsData: { success },
    computed: { isSuccess () { return this.success === 'success'; } },
    beforeCreate () { Object.assign(this, { $router: { push }, $t: (text: string) => text }); },
    methods: { activateSection: jest.fn(), localizedRoute: (s: string) => s, notifyEmptyCart },
    render: h => h('div')
  }).$mount() as Vue & { checkoutEntry: Promise<unknown>, success: string };
  const cleanup = () => page.$destroy();
  return { page, store, order, cleanup, payment, startup, push, notifyEmptyCart };
}

it.each([false, true])('starts payment without startup or idle waits when unchanged, flushes edits when pending (%s)', async pending => {
  const { page, store, payment, startup, order, cleanup } = mountCheckout({ quantity: pending ? 2 : 1, hasTotals: true, pendingCoupon: pending });
  // A sent quantity starts its own refresh, which entry does not wait for
  const preparation = pending ? ['write quantity', 'methods', 'totals', 'apply coupon', 'payment details'] : ['payment details'];
  expect(page.checkoutEntry).toBeInstanceOf(Promise);
  await flush();
  expect(order).toEqual(preparation);
  payment.resolve();
  await page.checkoutEntry;
  expect(order).toEqual([...preparation, 'methods', 'totals']);
  expect(store.state.cart.platformTotals.base_grand_total).toBe(pending ? 20 : 10);
  startup.resolve();
  cleanup();
});

it('waits for a quantity that is already being sent, without another write', async () => {
  const write = deferred();
  const { page, payment, order, cleanup } = mountCheckout({
    hasTotals: true,
    prepare: (store) => {
      jest.mocked(CartService.updateItem).mockImplementationOnce(async () => {
        order.push('write quantity');
        await write.promise;
        return { resultCode: 200, result: { sku: 'one', item_id: 7, qty: 1, quote_id: 'quote' } } as any;
      });
      store.dispatch('cart/updateQuantity', { product: store.state.cart.cartItems[0], qty: 2 });
      store.dispatch('cart/flushPendingQuantities');
    }
  });
  await flush();
  expect(order).toEqual(['write quantity']);
  write.resolve();
  await flush();
  payment.resolve();
  await page.checkoutEntry;
  expect(order).toEqual(['write quantity', 'methods', 'totals', 'payment details', 'methods', 'totals']);
  cleanup();
});

it.each([200, 500])('reads the cart back after a rejected quantity before the coupon and the only refresh (read %s)', async readCode => {
  const read = deferred();
  const { page, payment, order, cleanup } = mountCheckout({
    quantity: 2, hasTotals: true, pendingCoupon: true,
    prepare: () => {
      jest.mocked(CartService.updateItem).mockImplementationOnce(async () => {
        order.push('write quantity');
        return { resultCode: 500, result: 'Rejected' } as any;
      });
      jest.mocked(CartService.getItems).mockImplementationOnce(async () => {
        order.push('read cart');
        await read.promise;
        return { resultCode: readCode, result: [{ sku: 'one', item_id: 7, qty: 1, quote_id: 'quote' }] } as any;
      });
    }
  });
  await flush();
  expect(order).toEqual(['write quantity', 'read cart']);
  read.resolve();
  await flush();
  payment.resolve();
  await page.checkoutEntry;
  expect(order.filter(step => !['methods', 'totals'].includes(step)))
    .toEqual(['write quantity', 'read cart', 'apply coupon', 'payment details']);
  expect(order.slice(-2)).toEqual(['methods', 'totals']);
  cleanup();
});

it('refreshes once when checkout is left while the quantity is being sent', async () => {
  const write = deferred();
  const { page, store, order, cleanup } = mountCheckout({
    quantity: 2, hasTotals: true,
    prepare: () => {
      jest.mocked(CartService.updateItem).mockImplementationOnce(async () => {
        order.push('write quantity');
        await write.promise;
        return { resultCode: 200, result: { sku: 'one', item_id: 7, qty: 1, quote_id: 'quote' } } as any;
      });
    }
  });
  await flush();
  cleanup();
  write.resolve();
  await page.checkoutEntry;
  await flush();
  expect(order).toEqual(['write quantity', 'methods', 'totals']);
  expect(store.getters['cart/isTotalsSyncRequired']).toBe(false);
});

it('applies a pending coupon only after the refresh of a sent quantity has finished', async () => {
  const refresh = deferred();
  const { page, payment, order, cleanup } = mountCheckout({
    quantity: 2, hasTotals: true, pendingCoupon: true,
    prepare: () => {
      jest.mocked(CartService.getTotals).mockImplementationOnce(async () => {
        order.push('totals');
        await refresh.promise;
        return { resultCode: 200, result: { base_grand_total: 20, items: [{ item_id: 7, qty: 2 }] } } as any;
      });
    }
  });
  await flush();
  expect(order).toEqual(['write quantity', 'methods', 'totals']);
  refresh.resolve();
  await flush();
  payment.resolve();
  await page.checkoutEntry;
  expect(order).toEqual(['write quantity', 'methods', 'totals', 'apply coupon', 'payment details', 'methods', 'totals']);
  cleanup();
});

it('keeps the success page when the order of a logged-in customer clears the cart', async () => {
  const { page, store, payment, push, notifyEmptyCart, cleanup } = mountCheckout({ hasTotals: true });
  await flush();
  payment.resolve();
  await page.checkoutEntry;

  // The order is known before the cart is cleared and before the success route is shown
  store.hotUpdate({ modules: { checkout: {
    namespaced: true, getters: { getSuccessOrderData: () => ({ order: {} }) }
  } } });
  jest.mocked(CartService.getItems).mockResolvedValue({ resultCode: 200, result: [] } as any);
  await store.dispatch('cart/clear', { disconnect: false });
  await store.dispatch('cart/pullServerCart');
  EventBus.$emit('cart-after-delete', { items: [] });
  await flush();

  expect(push).not.toHaveBeenCalled();
  expect(notifyEmptyCart).not.toHaveBeenCalled();
  cleanup();
});

it('leaves a checkout step when the cart becomes empty', async () => {
  const { page, store, payment, push, notifyEmptyCart, cleanup } = mountCheckout({ hasTotals: true });
  await flush();
  payment.resolve();
  await page.checkoutEntry;

  store.commit(`cart/${types.CART_LOAD_CART}`, []);
  EventBus.$emit('cart-after-delete', { items: [] });

  expect(push).toHaveBeenCalledWith('/');
  expect(notifyEmptyCart).toHaveBeenCalledTimes(1);
  cleanup();
});

it.each(['left', 'success'])('does not report a visit after checkout is %s', async ended => {
  const { page, payment, startup, order, cleanup } = mountCheckout();
  await flush();
  if (ended === 'left') page.$destroy();
  else page.success = 'success';
  payment.resolve();
  startup.resolve();
  await flush();
  expect(order).toEqual(['payment details']);
  cleanup();
});

it.each([undefined, 'success'])('notifies and redirects an empty cart without payment or methods (route param: %s)', async success => {
  const { startup, order, cleanup, push, notifyEmptyCart } = mountCheckout({ quantity: 0, success });
  startup.resolve();
  await flush();
  expect(notifyEmptyCart).toHaveBeenCalledTimes(1);
  expect(push).toHaveBeenCalledWith('/');
  expect(order).toEqual([]);
  cleanup();
});

it('keeps a genuine success visit with in-memory order data in place', async () => {
  const { page, order, cleanup, push, notifyEmptyCart } = mountCheckout({ quantity: 0, success: 'success', hasOrder: true });
  await flush();
  expect(page.checkoutEntry).toBeNull();
  expect(notifyEmptyCart).not.toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
  expect(order).toEqual([]);
  cleanup();
});

it.each(['payment details', 'totals'])('does not retry when %s fails', async stage => {
  const { payment, startup, order, cleanup } = mountCheckout({ failRefresh: stage === 'totals' });
  await flush();
  if (stage === 'totals') payment.resolve();
  else payment.reject(new Error('payment unavailable'));
  startup.resolve();
  await flush();
  expect(order).toEqual(stage === 'totals' ? ['payment details', 'methods', 'totals'] : ['payment details']);
  cleanup();
});

it('requires complete, successfully applied totals for the current payment quote, including zero totals', () => {
  const { store, cleanup } = mountCheckout({ quantity: 0 });
  const totals = {
    base_grand_total: 0, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: 10,
    base_discount_amount: -10, quote_currency_code: 'USD'
  };
  const applyTotals = (platformTotals: object) => {
    store.commit(`cart/${types.CART_UPD_TOTALS}`, { platformTotals });
    store.commit(`cart/${types.CART_SET_TOTALS_SYNC}`);
  };
  applyTotals({ ...totals, base_shipping_amount: null });
  expect(store.getters['cart/getPaymentTotals']).toBeNull();
  applyTotals(totals);
  expect(store.getters['cart/getPaymentTotals']).toEqual(totals);
  store.commit(`cart/${types.CART_LOAD_CART_SERVER_TOKEN}`, 'replacement');
  expect(store.getters['cart/getPaymentTotals']).toBeNull();
  cleanup();
});
