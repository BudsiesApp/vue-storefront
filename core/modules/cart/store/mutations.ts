import Vue from 'vue'
import { MutationTree } from 'vuex'
import config from 'config'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { ProductDiscountedPrice } from '@vue-storefront/core/modules/catalog'

import productsEquals from './../helpers/productsEquals'
import CartItem from '../types/CartItem'
import getCartItemKey from '../helpers/get-cart-item-key.function'
import { updateCartItemEstimatedShipment } from '../helpers/update-cart-item-estimated-shipment.function'
import * as types from './mutation-types'
import CartState from '../types/CartState'

const mutations: MutationTree<CartState> = {
  [types.CART_SAVE_ITEM] (state, { product, sentItemId }) {
    const record = state.cartItems.find(
      ({ server_item_id: id }) => id && (id === sentItemId || id === product.server_item_id)
    ) || state.cartItems.find((item) => !item.server_item_id && productsEquals(item, product))

    if (record) {
      EventBus.$emit('cart-before-update', { product: record })
      // A new array, so that a running pull sees the change
      state.cartItems = state.cartItems.map((item) => item === record ? product : item)
      EventBus.$emit('cart-after-update', { product })
    } else {
      EventBus.$emit('cart-before-add', { product })
      state.cartItems = [...state.cartItems, product]
    }
  },
  [types.CART_SET_ITEMS] (state, { items }) {
    state.cartItems = items
  },
  [types.CART_SET_TOTALS_SYNC] (state) {
    state.cartServerLastTotalsSyncDate = new Date().getTime()
    state.isTotalsSyncRequired = false
  },
  // Totals belong to a quote and must not survive its replacement or explicit clearing.
  [types.CART_RESET_TOTALS_SYNC] (state) {
    state.cartServerLastTotalsSyncDate = 0
    state.itemsAfterPlatformTotals = {}
    state.platformTotals = null
    state.platformTotalSegments = null
    state.storedTotals = null
    state.hasTotalsRefreshFailed = false
  },
  [types.CART_DEL_ITEM] (state, { product }) {
    EventBus.$emit('cart-before-delete', { items: state.cartItems })
    state.cartItems = state.cartItems.filter((item) =>
      item.server_item_id !== product.server_item_id ||
      // Lines without an ID differ only in their product and options
      (!product.server_item_id && getCartItemKey(item) !== getCartItemKey(product))
    )
    EventBus.$emit('cart-after-delete', { items: state.cartItems })
  },
  [types.SET_TOTALS_SYNC_REQUIRED] (state) {
    state.isTotalsSyncRequired = true
  },
  [types.SET_STORED_TOTALS] (state, totals) {
    state.storedTotals = totals
  },
  [types.SET_PENDING_QUANTITY] (state, { itemId, qty }) {
    Vue.set(state.pendingQuantities, itemId, qty)
  },
  [types.REMOVE_PENDING_QUANTITY] (state, itemId: string) {
    Vue.delete(state.pendingQuantities, itemId)
  },
  [types.CART_UPD_ITEM_PROPS] (state, { product }) {
    const record = state.cartItems.find((item) => product.server_item_id
      ? item.server_item_id === product.server_item_id
      : productsEquals(item, product))
    if (record) {
      EventBus.$emit('cart-before-itemchanged', { item: record })
      Object.entries(product).forEach(([key, value]) => Vue.set(record, key, value))
      EventBus.$emit('cart-after-itemchanged', { item: record })
    }
  },
  [types.CART_UPD_SHIPPING] (state, shippingMethod) {
    state.shipping = shippingMethod
  },
  [types.CART_LOAD_CART] (state, storedItems) {
    state.cartItems = storedItems || []
    state.cartIsLoaded = true

    // EventBus.$emit('order/PROCESS_QUEUE', { config: config }) // process checkout queue
    EventBus.$emit('sync/PROCESS_QUEUE', { config }) // process checkout queue
    EventBus.$emit('application-after-loaded')
    EventBus.$emit('cart-after-loaded')
  },
  [types.CART_LOAD_CART_SERVER_TOKEN] (state, token) {
    if (state.cartServerToken !== token) {
      mutations[types.CART_RESET_TOTALS_SYNC](state)
    }
    state.cartServerToken = token
  },
  [types.CART_SET_PENDING_COUPON] (state, couponCode: string | null) {
    state.pendingCouponCode = couponCode || null
  },
  [types.CART_UPD_TOTALS] (state, { itemsAfterPlatformTotals, platformTotals, platformTotalSegments }) {
    state.itemsAfterPlatformTotals = itemsAfterPlatformTotals
    state.platformTotals = platformTotals
    state.platformTotalSegments = platformTotalSegments
    EventBus.$emit('cart-after-updatetotals', { platformTotals, platformTotalSegments: platformTotalSegments })
  },
  [types.CART_UPD_PAYMENT] (state, paymentMethod) {
    state.payment = paymentMethod
  },
  [types.CART_TOGGLE_MICROCART] (state) {
    state.isMicrocartOpen = !state.isMicrocartOpen
  },
  [types.CART_UPDATE_BYPASS_COUNTER] (state, { counter }) {
    state.connectBypassCount = state.connectBypassCount + counter
  },
  [types.CART_SET_LOCAL_DATA_LOADED] (state, isLoaded: boolean) {
    state.isLocalDataLoaded = isLoaded;
  },
  [types.CART_UPDATE_ITEM_ESTIMATED_SHIPMENT] (state, serverItem) {
    const clientCartItem: CartItem | undefined = state.cartItems.find(
      (cartItem) => productsEquals(cartItem, serverItem)
    )

    if (!clientCartItem) {
      return;
    }

    const serverItemEstimatedShipment = serverItem.extension_attributes?.estimated_shipment;
    updateCartItemEstimatedShipment(clientCartItem, serverItemEstimatedShipment);
  },
  [types.CART_SET_PRODUCT_DISCOUNTED_PRICE] (state, productDiscountedPrice: Record<string, ProductDiscountedPrice>) {
    state.productDiscountedPrice = { ...productDiscountedPrice };
  },
  [types.SET_EXCHANGE_RATE] (state, exchangeRate: number) {
    state.exchangeRate = exchangeRate || 1;
  },
  [types.SET_IS_SHIPPING_METHODS_SYNCING] (state, isSyncing: boolean) {
    state.isShippingMethodsSyncing = isSyncing;
  },
  [types.SET_IS_SHIPPING_METHODS_SYNCING_ERROR] (state, hasError: boolean) {
    state.isShippingMethodsSyncingError = hasError;
  },
  [types.START_SHIPPING_METHODS_LOOKUP] (state) {
    state.shippingMethodsLookupId++;
  },
  [types.SET_SHIPPING_METHODS_LOOKUP_CONTEXT] (state, context: CartState['shippingMethodsLookupContext']) {
    state.shippingMethodsLookupContext = context;
  },
  // Counts the running operations, because a pull can run inside a change
  [types.START_CART_UPDATE] (state) {
    state.cartUpdateDepth++;
  },
  [types.FINISH_CART_UPDATE] (state) {
    state.cartUpdateDepth = Math.max(0, state.cartUpdateDepth - 1);
  },
  [types.SET_STARTUP_PROMISE] (state, promise: Promise<unknown>) {
    state.startupPromise = promise;
  },
  [types.ADD_CONNECTION_PROMISE] (state, promise: Promise<unknown>) {
    state.connectionPromises.push(promise);
  },
  [types.REMOVE_CONNECTION_PROMISE] (state, promise: Promise<unknown>) {
    state.connectionPromises = state.connectionPromises.filter(item => item !== promise);
  },
  [types.START_TOTALS_SYNC] (state) {
    state.totalsSyncDepth++;
  },
  // Numbers the totals refreshes in the order they start, so a response can tell that a newer refresh superseded it
  [types.START_TOTALS_REFRESH] (state) {
    state.totalsRefreshId = (state.totalsRefreshId || 0) + 1;
  },
  [types.SET_TOTALS_REFRESH_FAILED] (state, failed: boolean) {
    state.hasTotalsRefreshFailed = failed

    // The next lookup cannot rely on an earlier one after a failure.
    if (failed) state.shippingMethodsLookupContext = null
  },
  [types.FINISH_TOTALS_SYNC] (state) {
    state.totalsSyncDepth = Math.max(0, state.totalsSyncDepth - 1);
  },
  [types.SET_IS_TOTALS_SYNCING] (state, isSyncing: boolean) {
    state.isTotalsSyncing = isSyncing;
  },
  [types.SET_IS_PAYMENT_METHODS_SYNCING] (state, isSyncing: boolean) {
    state.isPaymentMethodsSyncing = isSyncing;
  },
  [types.SET_IS_COUPON_PROCESSING] (state, isProcessing: boolean) {
    state.isCouponProcessing = isProcessing;
  }
}

export default mutations
