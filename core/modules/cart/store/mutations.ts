import Vue from 'vue'
import { MutationTree } from 'vuex'
import config from 'config'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { ProductDiscountedPrice } from '@vue-storefront/core/modules/catalog'

import productsEquals from './../helpers/productsEquals'
import CartItem from '../types/CartItem'
import { findCartLineById, getPendingQuantityKey } from '../helpers/cart-line.function'
import { updateCartItemEstimatedShipment } from '../helpers/update-cart-item-estimated-shipment.function'
import * as types from './mutation-types'
import CartState from '../types/CartState'

function prunePendingQuantities (state: CartState): void {
  const keys = new Set(state.cartItems.map(getPendingQuantityKey))

  Object.keys(state.pendingQuantities)
    .filter((key) => !keys.has(key))
    .forEach((key) => Vue.delete(state.pendingQuantities, key))
}

// Replaces the line that was sent. Another tab can already have replaced it with the returned one.
function replaceCartLine (state: CartState, product: CartItem, sentItemId?: number | string): boolean {
  const record = findCartLineById(state.cartItems, sentItemId) || findCartLineById(state.cartItems, product.server_item_id)

  if (!record) {
    return false
  }

  EventBus.$emit('cart-before-update', { product: record })
  Vue.set(state.cartItems, state.cartItems.indexOf(record), product)

  return true
}

const mutations: MutationTree<CartState> = {
  /**
   * Add a line that the server saved
   * @param {Object} product data format for products is described in /doc/ElasticSearch data formats.md
   */
  [types.CART_ADD_ITEM] (state, { product, sentItemId }) {
    if (!replaceCartLine(state, product, sentItemId)) {
      EventBus.$emit('cart-before-add', { product })
      state.cartItems.push(product)
    }
  },
  [types.CART_UPD_ITEM] (state, { product, sentItemId }) {
    if (replaceCartLine(state, product, sentItemId)) {
      EventBus.$emit('cart-after-update', { product })
    } else {
      // Another tab replaced the line meanwhile, so the cart is read after the change
      state.isCartReadDue = true
    }
  },
  [types.CART_SET_ITEMS] (state, { items }) {
    state.cartItems = items || []
    prunePendingQuantities(state)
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
    state.displayTotals = null
    state.hasTotalsRefreshFailed = false
  },
  [types.CART_DEL_ITEM] (state, { product }) {
    EventBus.$emit('cart-before-delete', { items: state.cartItems })
    const record = findCartLineById(state.cartItems, product.server_item_id) || product
    state.cartItems = state.cartItems.filter(item => item !== record)
    prunePendingQuantities(state)
    EventBus.$emit('cart-after-delete', { items: state.cartItems })
  },
  [types.SET_TOTALS_SYNC_REQUIRED] (state) {
    state.isTotalsSyncRequired = true
  },
  [types.SET_DISPLAY_TOTALS] (state, totals) {
    state.displayTotals = totals
  },
  [types.SET_PENDING_QUANTITY] (state, { key, qty }) {
    Vue.set(state.pendingQuantities, key, { qty })
  },
  [types.REMOVE_PENDING_QUANTITY] (state, key: string) {
    Vue.delete(state.pendingQuantities, key)
  },
  [types.SET_CART_READ_DUE] (state, isDue: boolean) {
    state.isCartReadDue = isDue
  },
  [types.SET_TOTALS_ITEMS_CORRECTED] (state, isCorrected: boolean) {
    state.isTotalsItemsCorrected = isCorrected
  },
  [types.CART_UPD_ITEM_PROPS] (state, { product }) {
    let record = state.cartItems.find(p => (productsEquals(p, product) || (p.server_item_id && p.server_item_id === product.server_item_id)))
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
  // Requests that are still running belong to the ended connection, also when it had no cart ID yet
  [types.BUMP_CART_GENERATION] (state) {
    state.cartGeneration++
  },
  [types.CART_LOAD_CART_SERVER_TOKEN] (state, token) {
    if (state.cartServerToken === token) {
      return
    }

    // Everything that belongs to the previous cart goes away with it. The first ID of a cart replaces nothing.
    if (state.cartServerToken) {
      state.cartGeneration++
      state.cartItems = []
      state.pendingQuantities = {}
      state.isCartReadDue = false
      state.isTotalsItemsCorrected = false
    }

    mutations[types.CART_RESET_TOTALS_SYNC](state)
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
  [types.CART_ADDING_ITEM] (state, { isAdding }) {
    state.isAddingToCart = isAdding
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
  [types.SET_IS_CART_SYNCING] (state, isSyncing: boolean) {
    state.isCartSyncing = isSyncing;
  },
  [types.SET_SYNC_PROMISE] (state, syncPromise: Promise<unknown> | null) {
    state.syncPromise = syncPromise;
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
