import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { CartService } from '@vue-storefront/core/data-resolver'
import { Logger } from '@vue-storefront/core/lib/logger'
import i18n from '@vue-storefront/i18n'
import ServerError from 'src/modules/shared/types/server-error'
import config from 'config'

import { cartHooksExecutors } from './../../hooks'
import type CartItem from '../../types/CartItem'
import prepareProductsToAdd from '../../helpers/prepareProductsToAdd'
import productsEquals from '../../helpers/productsEquals'
import validateProduct from '../../helpers/validateProduct'
import createCartItemForUpdate from '../../helpers/createCartItemForUpdate'
import * as notifications from '../../helpers/notifications'
import { holdCartUpdate, sendCartChange } from '../../helpers/cart-request.function'
import { toCartLine } from '../../helpers/to-cart-line.function'

export interface CartAddResult {
  clientNotifications: any[],
  // Missing when the product was not added
  savedItem?: any
}

const itemActions = {
  updateItem ({ commit }, { product }) {
    commit(types.CART_UPD_ITEM_PROPS, { product })
  },
  getItem ({ getters }, { product }) {
    return getters.getCartItems.find(p => productsEquals(p, product))
  },
  async addItem ({ dispatch }, { productToAdd }: { productToAdd: CartItem }): Promise<CartAddResult> {
    const { cartItem } = cartHooksExecutors.beforeAddToCart({ cartItem: productToAdd })

    return dispatch('addItems', { productsToAdd: prepareProductsToAdd(cartItem), originalItem: cartItem })
  },
  async checkProductStatus ({ dispatch, getters }, { product }) {
    const record = getters.getCartItems.find(p => productsEquals(p, product))
    const qty = record ? record.qty + 1 : (product.qty ? product.qty : 1)

    return dispatch('stock/queueCheck', { product, qty }, { root: true })
  },
  async addItems (context, { productsToAdd, originalItem }: {
    productsToAdd: CartItem[], originalItem?: CartItem
  }): Promise<CartAddResult> {
    const { dispatch, getters } = context
    const result: CartAddResult = { clientNotifications: [] }

    await holdCartUpdate(context, async () => {
      for (const product of productsToAdd) {
        const errors = validateProduct(product)

        if (errors.length) {
          result.clientNotifications.push(...notifications.createNotifications({ type: 'error', messages: errors }))
          continue
        }

        const { status, onlineCheckTaskId } = await dispatch('checkProductStatus', { product })

        if (status === 'volatile' && !config.stock.allowOutOfStockInCart) {
          result.clientNotifications.push(notifications.unsafeQuantity())
        }

        if (status === 'out_of_stock') {
          result.clientNotifications.push(notifications.outOfStock())
        }

        if (status !== 'ok' && status !== 'volatile') continue

        const createTask = await dispatch('create', { ignoreClientItemsCount: true })
          .catch((error) => Logger.error(error, 'cart')())

        if (!getters.getCartToken) {
          throw new ServerError(createTask?.result || i18n.t('Something went wrong. Please try again.').toString())
        }

        const line: CartItem | undefined = getters.getCartItems.find((item) => productsEquals(item, product))

        result.savedItem = await dispatch('saveItem', {
          product: { ...(line || product), onlineStockCheckid: onlineCheckTaskId },
          itemId: line?.server_item_id,
          qty: (line?.qty || 0) + parseInt(String(product.qty || 1), 10)
        })

        cartHooksExecutors.afterAddToCart({
          cartItem: productsToAdd.length === 1 && originalItem ? originalItem : product,
          savedItem: result.savedItem
        })
        result.clientNotifications.push(notifications.productAddedToCart())
      }
    })

    if (result.savedItem) {
      const refresh = dispatch('refreshAfterChange')

      // The caller reports the add after the pending coupon is applied
      if (getters.getPendingCouponCode) await refresh
    }

    return result
  },
  /** Adds, edits or changes the quantity of one line. The caller holds the busy state. */
  async saveItem (context, { product, itemId, qty }: { product: CartItem, itemId?: number | string, qty: number }) {
    const { commit, getters } = context
    const savedItem = await sendCartChange(context, () => CartService.updateItem(
      getters.getCartToken,
      createCartItemForUpdate(product, { itemId, qty })
    ))

    commit(types.CART_SAVE_ITEM, { product: toCartLine(product, savedItem), sentItemId: itemId })

    return savedItem
  },
  async removeItem (context, payload): Promise<void> {
    const { commit, dispatch, getters } = context
    const { cartItem } = cartHooksExecutors.beforeRemoveFromCart({ cartItem: payload.product || payload })

    await holdCartUpdate(context, async () => {
      const deletedItem: any = { sku: cartItem.sku, item_id: cartItem.server_item_id }
      await sendCartChange(context, () => CartService.deleteItem(getters.getCartToken, deletedItem))

      commit(types.CART_DEL_ITEM, { product: cartItem })
      cartHooksExecutors.afterRemoveFromCart({ cartItem })
    })

    dispatch('refreshAfterChange')
  },
  async editItem (context, { product, waitForTotalsUpdate = false }): Promise<void> {
    const { dispatch } = context

    await holdCartUpdate(context, () => dispatch('saveItem', {
      product,
      itemId: product.server_item_id,
      qty: product.qty
    }))

    const refresh = dispatch('refreshAfterChange')

    if (waitForTotalsUpdate) await refresh
  }
}

export default itemActions
