import { GetterTree } from 'vuex'
import sumBy from 'lodash-es/sumBy'
import CartState from '../types/CartState'
import RootState from '@vue-storefront/core/types/RootState'
import AppliedCoupon from '../types/AppliedCoupon'
import { onlineHelper, isServer, PriceHelper } from '@vue-storefront/core/helpers'
import { calculateTotals } from '@vue-storefront/core/modules/cart/helpers'
import config from 'config'

import CartItem from '../types/CartItem'
import getCartItemKey from '../helpers/get-cart-item-key.function'
import { doTotalsMatchCart } from '../helpers/do-totals-match-cart.function'
import { hasUsablePaymentTotals } from '../helpers/has-usable-payment-totals'
import { createShippingLookupAddress, createShippingLookupCart } from '../helpers/create-shipping-lookup-context.function'
import { IS_SHIPPING_METHODS_SYNCING, IS_SHIPPING_METHODS_SYNCING_ERROR, IS_CART_UPDATING, IS_TOTALS_SYNCING, IS_PAYMENT_METHODS_SYNCING, IS_COUPON_PROCESSING, IS_COUPON_INTERACTION_BLOCKED } from './getter-types'

const localizePrice = ({ regular, special }: PriceHelper.ProductPrice, exchangeRate: number): PriceHelper.ProductPrice => ({
  regular: regular * exchangeRate,
  special: special === null ? null : special * exchangeRate
})

const getters: GetterTree<CartState, RootState> = {
  getCartToken: state => state.cartServerToken,
  getLastTotalsSyncDate: state => state.cartServerLastTotalsSyncDate,
  getPaymentTotals: ({ cartServerToken, cartServerLastTotalsSyncDate, platformTotals }) => {
    if (!cartServerToken || !cartServerLastTotalsSyncDate || !platformTotals) return null

    return hasUsablePaymentTotals(platformTotals) ? platformTotals : null
  },
  isCartBusy: (state, getters) => getters.isCartLocked || getters.isTotalsSettling || getters.IS_COUPON_PROCESSING,
  hasTotalsRefreshFailed: state => state.hasTotalsRefreshFailed,
  isShippingMethodsLookupOutdated: (state, getters, rootState, rootGetters) => {
    const context = state.shippingMethodsLookupContext

    return !context ||
      context.address !== createShippingLookupAddress(rootGetters['checkout/getShippingDetails']) ||
      context.cart !== createShippingLookupCart(state)
  },
  hasPendingQuantityChange: (state) => Object.keys(state.pendingQuantities || {}).length > 0 || state.cartItems.some((item) => {
    const appliedItem = state.itemsAfterPlatformTotals?.[item.server_item_id]

    return !appliedItem || appliedItem.qty !== item.qty
  }),
  getDisplayQuantity: (state) => (product: CartItem): number =>
    state.pendingQuantities[product.server_item_id] ?? product.qty,
  hasTotalsItemsMismatch: (state) => {
    const totalsIds = Object.keys(state.itemsAfterPlatformTotals || {})
    const cartIds = new Set(state.cartItems.map((item) => String(item.server_item_id)))

    return totalsIds.length !== cartIds.size || totalsIds.some((id) => !cartIds.has(id))
  },
  // Only the catalog gives a line the product ID
  hasItemsWithoutProductDetails: state => state.cartItems.some((item) => !item.id),
  hasActiveConnection: state => state.connectionPromises.length > 0,
  canStartExpressCheckout: (state, getters) => !!getters.getPaymentTotals &&
    !getters.isCartBusy &&
    !getters.hasActiveConnection &&
    !getters.hasTotalsRefreshFailed &&
    !getters.isTotalsSyncRequired &&
    !getters.hasPendingQuantityChange &&
    !getters.hasTotalsItemsMismatch,
  getPendingCouponCode: state => state.pendingCouponCode,
  getShippingMethod: state => state.shipping,
  getPaymentMethod: state => state.payment,
  isTotalsSyncRequired: state => state.isTotalsSyncRequired || !state.cartServerLastTotalsSyncDate,
  getCartItems: state => state.cartItems,
  isTotalsSyncEnabled: () => config.cart.synchronize_totals && onlineHelper.isOnline && !isServer,
  isCartConnected: state => !!state.cartServerToken,
  getFirstShippingMethod: state => state.shipping instanceof Array ? state.shipping[0] : state.shipping,
  getFirstPaymentMethod: state => state.payment instanceof Array ? state.payment[0] : state.payment,
  getTotals: ({ cartItems, cartServerToken, platformTotalSegments, storedTotals }, getters) => {
    if (onlineHelper.isOnline) {
      if (platformTotalSegments) return platformTotalSegments
      if (doTotalsMatchCart(storedTotals, cartServerToken, cartItems)) return storedTotals.platformTotalSegments
    }

    return calculateTotals(getters.getFirstShippingMethod, getters.getFirstPaymentMethod, cartItems)
  },
  getItemsTotalQuantity: ({ cartItems }) => config.cart.minicartCountType === 'items' ? cartItems.length : sumBy(cartItems, p => p.qty),
  getCoupon: ({ platformTotals }): AppliedCoupon | false =>
    !platformTotals?.coupon_code ? false : { code: platformTotals.coupon_code, discount: platformTotals.discount_amount },
  isVirtualCart: ({ cartItems }) => cartItems.length ? cartItems.every((item) => item.extension_attributes?.is_virtual_item) : false,
  canUpdateMethods: (state, getters) => !isServer && onlineHelper.isOnline && getters.isCartConnected,
  canSyncTotals: (state, getters) => getters.isTotalsSyncEnabled && getters.isCartConnected,
  isCartEmpty: state => state.cartItems.length === 0,
  bypassCounter: state => state.connectBypassCount,
  getShippingMethodCode: state => state.shipping && state.shipping.method_code,
  getPaymentMethodCode: state => state.payment && state.payment.code,
  isCartLocked: state => state.cartUpdateDepth > 0 || Object.keys(state.pendingQuantities || {}).length > 0,
  getIsMicroCartOpen: state => state.isMicrocartOpen,
  isLocalDataLoaded: state => state.isLocalDataLoaded,
  [IS_COUPON_INTERACTION_BLOCKED]: (state, getters) => Boolean(
    getters.isCartLocked || state.isCouponProcessing || state.totalsSyncDepth > 0
  ),
  localizedCartItemPriceDictionary: (state, getters) => {
    const _cartItemPriceDictionary = getters.cartItemPriceDictionary;
    const prices: Record<string, PriceHelper.ProductPrice> = {};
    const exchangeRate: number = state.exchangeRate;

    for (const key of Object.keys(_cartItemPriceDictionary)) {
      const price = _cartItemPriceDictionary[key];

      prices[key] = localizePrice(price, exchangeRate)
    }

    return prices;
  },
  getLocalizedDisplayPrice: (state, getters) => (product: CartItem): PriceHelper.ProductPrice => localizePrice(
    PriceHelper.getCartItemPrice({ ...product, qty: getters.getDisplayQuantity(product) }, state.productDiscountedPrice),
    state.exchangeRate
  ),
  cartItemPriceDictionary: (
    state,
    getters
  ): Record<string, PriceHelper.ProductPrice> => {
    const cartItems: CartItem[] = getters['getCartItems'];
    const cartItemPrices: Record<string, PriceHelper.ProductPrice> = {};

    for (const cartItem of cartItems) {
      const cartItemKey = getCartItemKey(cartItem);

      cartItemPrices[cartItemKey] = PriceHelper.getCartItemPrice(
        cartItem,
        state.productDiscountedPrice
      );
    }

    return cartItemPrices;
  },
  getCartItemPrice: (state, getters): (cartItem: CartItem) => PriceHelper.ProductPrice => {
    return (cartItem: CartItem) => {
      const cartItemKey = getCartItemKey(cartItem);
      const price: PriceHelper.ProductPrice | undefined =
        cartItemKey
          ? getters['cartItemPriceDictionary'][cartItemKey]
          : undefined;

      if (price) {
        return price;
      }

      return PriceHelper.getCartItemPrice(
        cartItem,
        state.productDiscountedPrice
      )
    }
  },
  [IS_SHIPPING_METHODS_SYNCING]: (state) => state.isShippingMethodsSyncing,
  [IS_SHIPPING_METHODS_SYNCING_ERROR]: (state) => state.isShippingMethodsSyncingError,
  [IS_CART_UPDATING]: (state) => state.cartUpdateDepth > 0,
  [IS_TOTALS_SYNCING]: (state) => state.isTotalsSyncing,
  isTotalsSettling: (state) => state.totalsSyncDepth > 0,
  [IS_PAYMENT_METHODS_SYNCING]: (state) => state.isPaymentMethodsSyncing,
  [IS_COUPON_PROCESSING]: (state) => state.isCouponProcessing
}

export default getters
