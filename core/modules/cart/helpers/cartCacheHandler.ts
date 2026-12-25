import * as types from '../store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'

import { StorageManager } from '@vue-storefront/core/lib/storage-manager'

function store (key: string, value: unknown): Promise<unknown> {
  return StorageManager.get('cart').setItem(key, value).catch((reason) => {
    Logger.error(reason)() // it doesn't work on SSR
  })
}

export const cartCacheHandlerPlugin = (mutation, state) => {
  const type = mutation.type;

  if (
    type.endsWith(types.CART_LOAD_CART) ||
    type.endsWith(types.CART_ADD_ITEM) ||
    type.endsWith(types.CART_DEL_ITEM) ||
    type.endsWith(types.CART_UPD_ITEM) ||
    type.endsWith(types.CART_SET_ITEMS) ||
    type.endsWith(types.CART_UPD_ITEM_PROPS)
  ) {
    return store('current-cart', state.cart.cartItems)
  } else if (
    type.endsWith(types.CART_LOAD_CART_SERVER_TOKEN)
  ) {
    // The ID goes first, so that other tabs apply the items to the right cart
    const token = store('current-cart-token', state.cart.cartServerToken)

    return Promise.all([token, store('current-cart', state.cart.cartItems)])
  } else if (
    type.endsWith(types.CART_SET_PENDING_COUPON)
  ) {
    return store('pending-coupon-code', state.cart.pendingCouponCode)
  } else if (
    type.endsWith(types.CART_UPD_TOTALS)
  ) {
    return store('current-totals', {
      cartId: state.cart.cartServerToken,
      platformTotalSegments: state.cart.platformTotalSegments,
      platformTotals: state.cart.platformTotals,
      itemsAfterPlatformTotals: state.cart.itemsAfterPlatformTotals
    })
  } else if (
    type.endsWith(types.CART_RESET_TOTALS_SYNC)
  ) {
    return store('current-totals', null)
  }
}
