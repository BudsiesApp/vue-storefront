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
import CartAddResult from '../../types/CartAddResult'
import LostResponseError from '../../types/LostResponseError'
import MissingLineError from '../../types/MissingLineError'
import SavedCartItem from '../../types/SavedCartItem'
import { holdCartUpdate, sendCartChange } from './cart-request'
import { toCartLine } from '../../helpers/to-cart-line.function'

/** Adds the units to an equal line, or a new line */
async function sendAdd ({ dispatch, getters }, product: CartItem, onlineStockCheckid) {
  const findLine = (): CartItem | undefined => getters.getCartItems.find((item) => productsEquals(item, product))
  const line = findLine()
  const qty = (line?.qty || 0) + parseInt(String(product.qty || 1), 10)
  const addedProduct: CartItem = product.type_id === 'configurable' && !line?.id
    ? await dispatch('addVariantData', { product })
    : product
  let savedItem: SavedCartItem

  try {
    savedItem = await dispatch('saveItem', {
      product: { ...(line || addedProduct), onlineStockCheckid },
      itemId: line?.server_item_id,
      qty
    })
  } catch (error) {
    // The pull after a lost response can show that the add was saved
    const saved = error instanceof LostResponseError ? findLine() : undefined

    if (saved?.qty !== qty) throw error

    savedItem = {
      item_id: saved.server_item_id,
      quote_id: saved.server_cart_id,
      sku: saved.sku as string,
      qty,
      extension_attributes: saved.extension_attributes
    }
  }

  return { addedProduct, savedItem, isNewLine: !line?.server_item_id }
}

const itemActions = {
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
    const { commit, dispatch, getters } = context
    const result: CartAddResult = { clientNotifications: [] }
    let refresh: Promise<unknown> | undefined

    try {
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

          const add = () => sendAdd(context, product, onlineCheckTaskId)
          const { addedProduct, savedItem, isNewLine } = await add().catch((error) => {
            // The pulled cart no longer has the line, so the add starts over with that cart
            if (error instanceof MissingLineError) return add()

            throw error
          })
          result.savedItem = savedItem

          const savedLine: CartItem | undefined = getters.getCartItems
            .find(({ server_item_id: id }) => id === savedItem.item_id)

          // A line that was saved or pulled without product details takes them from the added product
          if (savedLine && !savedLine.id) {
            commit(types.CART_SAVE_ITEM, {
              product: { ...addedProduct, ...savedLine, name: addedProduct.name },
              sentItemId: savedLine.server_item_id
            })
          }

          cartHooksExecutors.afterAddToCart({
            cartItem: productsToAdd.length === 1 && originalItem ? originalItem : product,
            savedItem
          })
          result.clientNotifications.push(
            isNewLine ? notifications.productAddedToCart() : notifications.productQuantityUpdated()
          )
        }
      })
    } finally {
      // Also when a later product fails after an earlier one was saved
      if (result.savedItem) refresh = dispatch('refreshAfterChange')
    }

    // The caller reports the add after the pending coupon is applied
    if (getters.getPendingCouponCode) await refresh

    return result
  },
  /** Adds, edits or changes the quantity of one line. The caller holds the busy state. */
  async saveItem (
    context,
    { product, itemId, qty }: { product: CartItem, itemId?: number | string, qty: number }
  ): Promise<SavedCartItem> {
    const { commit, getters } = context
    const savedItem = await sendCartChange(context, () => CartService.updateItem(
      getters.getCartToken,
      createCartItemForUpdate(product, { itemId, qty })
    ), itemId)

    // Totals requested before the change would restore the older quantity. The caller refreshes them.
    commit(types.START_TOTALS_REFRESH)
    commit(types.CART_SAVE_ITEM, { product: toCartLine(product, savedItem), sentItemId: itemId })

    return savedItem
  },
  async removeItem (context, payload): Promise<void> {
    const { commit, dispatch, getters } = context
    const { cartItem } = cartHooksExecutors.beforeRemoveFromCart({ cartItem: payload.product || payload })

    await holdCartUpdate(context, async () => {
      // A line without an ID never reached the server
      if (cartItem.server_item_id) {
        const deletedItem = { sku: cartItem.sku, item_id: cartItem.server_item_id }

        try {
          await sendCartChange<boolean>(
            context,
            () => CartService.deleteItem(getters.getCartToken, deletedItem),
            deletedItem.item_id
          )
        } catch (error) {
          const isPulled = error instanceof LostResponseError || error instanceof MissingLineError
          // Different products for the same plushie are equal too, so the SKU tells them apart.
          // Other products can get another SKU with a new ID, because the server adds the SKUs of custom options.
          const isSameProduct = (item: CartItem) => productsEquals(item, cartItem) &&
            (!cartItem.extension_attributes?.plushie_id || item.sku === cartItem.sku)

          // The pulled cart can show that the product is gone. Another device can also have given it a new ID.
          if (!isPulled || getters.getCartItems.some(isSameProduct)) throw error
        }
      }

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
