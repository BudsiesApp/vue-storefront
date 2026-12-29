import Vue from 'vue'
import { MutationTree } from 'vuex'
import config from 'config'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { ProductDiscountedPrice } from '@vue-storefront/core/modules/catalog'

import productsEquals from './../helpers/productsEquals'
import { findCartItem } from '../helpers/find-cart-item.function'
import CartItem from '../types/CartItem'
import { updateCartItemEstimatedShipment } from '../helpers/update-cart-item-estimated-shipment.function'
import * as types from './mutation-types'
import CartState from '../types/CartState'

// The number tells a synchronization whether the item changed again after it was sent
function markAsModified (record: CartItem) {
  Vue.set(record, 'isModified', true)
  Vue.set(record, 'modificationNumber', (record.modificationNumber || 0) + 1)
}

const mutations: MutationTree<CartState> = {
  /**
   * Add product to cart
   * @param {Object} product data format for products is described in /doc/ElasticSearch data formats.md
   */
  [types.CART_ADD_ITEM] (state, { product, source }) {
    const record = state.cartItems.find(p => productsEquals(p, product))
    if (!record) {
      let item = {
        ...product,
        qty: parseInt(product.qty ? product.qty : 1)
      }
      if (source !== 'server-import') {
        item.isModified = true
      }
      EventBus.$emit('cart-before-add', { product: item })
      state.cartItems.push(item)
    } else {
      EventBus.$emit('cart-before-update', { product: record })
      record.qty += parseInt((product.qty ? product.qty : 1))
      if (source !== 'server-import') {
        markAsModified(record)
      }
    }
  },
  [types.CART_SET_ITEMS_HASH] (state, hash = null) {
    state.cartItemsHash = hash
  },
  [types.CART_SET_SYNC] (state) {
    state.cartServerLastSyncDate = new Date().getTime()
  },
  [types.CART_SET_TOTALS_SYNC] (state) {
    state.cartServerLastTotalsSyncDate = new Date().getTime()
  },
  // Totals belong to a quote and must not survive its replacement or explicit clearing.
  [types.CART_RESET_TOTALS_SYNC] (state) {
    state.cartServerLastTotalsSyncDate = 0
    state.itemsAfterPlatformTotals = {}
    state.platformTotals = null
    state.platformTotalSegments = null
    state.hasTotalsRefreshFailed = false
  },
  [types.CART_DEL_ITEM] (state, { product, removeByParentSku = true }) {
    EventBus.$emit('cart-before-delete', { items: state.cartItems })
    state.cartItems = state.cartItems.filter(p => !productsEquals(p, product) && (p.parentSku !== product.sku || removeByParentSku === false))
    EventBus.$emit('cart-after-delete', { items: state.cartItems })
  },
  [types.CART_DEL_NON_CONFIRMED_ITEM] (state, { product, removeByParentSku = true }) {
    EventBus.$emit('cart-before-delete', { items: state.cartItems })
    state.cartItems = state.cartItems.filter(p => (!productsEquals(p, product) && (p.parentSku !== product.sku || removeByParentSku === false)) || p.server_item_id/* it's confirmed if server_item_id is set */)
    EventBus.$emit('cart-after-delete', { items: state.cartItems })
  },
  [types.CART_UPD_ITEM] (state, { product, qty }) {
    const record = state.cartItems.find(p => productsEquals(p, product))

    if (record) {
      EventBus.$emit('cart-before-update', { product: record })
      record.qty = parseInt(qty)
      markAsModified(record)
      EventBus.$emit('cart-after-update', { product: record })
    }
  },
  /**
   * Update the given fields of the cart item that matches `cartItem`, or `product` itself when it identifies the item.
   * `product` can be a copy of a cart item, so its modification state is not copied: `isModified` marks a new change.
   */
  [types.CART_UPD_ITEM_PROPS] (state, { product, cartItem = product }) {
    const record = findCartItem(state.cartItems, cartItem)
    if (record) {
      const { isModified, modificationNumber, ...props } = product
      EventBus.$emit('cart-before-itemchanged', { item: record })
      Object.entries(props).forEach(([key, value]) => Vue.set(record, key, value))
      if (isModified) {
        markAsModified(record)
      }
      EventBus.$emit('cart-after-itemchanged', { item: record })
    }
  },
  [types.CART_CLEAR_ITEM_MODIFIED] (state, { product }) {
    const record = findCartItem(state.cartItems, product)
    if (record) {
      Vue.set(record, 'isModified', false)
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
  // `modifiedItems` are the marked items a finished synchronization started with. One that changed again has its own synchronization.
  [types.SET_HAS_UNSENT_ITEMS] (state, { modifiedItems }: { modifiedItems: CartItem[] }) {
    state.hasUnsentItems = modifiedItems.some(item => {
      const record = findCartItem(state.cartItems, item)

      return record?.isModified && record.modificationNumber === item.modificationNumber
    })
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
