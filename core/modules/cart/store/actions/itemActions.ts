import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { CartService } from '@vue-storefront/core/data-resolver'
import { Logger } from '@vue-storefront/core/lib/logger'
import config from 'config'
import Task from '@vue-storefront/core/lib/sync/types/Task'

import { cartHooksExecutors } from './../../hooks'
import type CartItem from '../../types/CartItem'
import prepareProductsToAdd from '../../helpers/prepareProductsToAdd'
import productsEquals from '../../helpers/productsEquals'
import validateProduct from '../../helpers/validateProduct'
import createCartItemForUpdate from '../../helpers/createCartItemForUpdate'
import * as notifications from '../../helpers/notifications'
import { findCartLine } from '../../helpers/cart-line.function'
import { createCartError, createMissingCartError, UnansweredWriteError } from '../../helpers/create-cart-error.function'
import { isStandardProduct } from '../../helpers/is-standard-product.function'
import type { CartChangeFollowUp } from './writeActions'
import type { CartRead } from './readActions'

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
  async addItem ({ dispatch, commit }, { productToAdd }: { productToAdd: CartItem }): Promise<CartAddResult> {
    commit(types.CART_ADDING_ITEM, { isAdding: true })
    try {
      const { cartItem } = cartHooksExecutors.beforeAddToCart({ cartItem: productToAdd })

      return await dispatch('addItems', { productsToAdd: prepareProductsToAdd(cartItem), originalItem: cartItem })
    } finally {
      commit(types.CART_ADDING_ITEM, { isAdding: false })
    }
  },
  async checkProductStatus ({ dispatch, getters }, { product }) {
    const record = getters.getCartItems.find(p => productsEquals(p, product))
    const qty = record ? record.qty + 1 : (product.qty ? product.qty : 1)

    return dispatch('stock/queueCheck', { product, qty }, { root: true })
  },
  /** Sends one `update` for each product, one after another, and stops at the first failure */
  async addItems ({ dispatch }, { productsToAdd, originalItem }: {
    productsToAdd: CartItem[], originalItem?: CartItem
  }): Promise<CartAddResult> {
    const result: CartAddResult = { clientNotifications: [] }

    for (const product of productsToAdd) {
      const added: CartAddResult = await dispatch('addProduct', {
        product,
        originalItem: productsToAdd.length === 1 && originalItem ? originalItem : product
      })

      result.clientNotifications.push(...added.clientNotifications)
      result.savedItem = added.savedItem
    }

    return result
  },
  async addProduct ({ commit, dispatch, getters, state }, { product, originalItem }: {
    product: CartItem, originalItem: CartItem
  }): Promise<CartAddResult> {
    const generation = state.cartGeneration
    const quantity = parseInt(String(product.qty || 1), 10)

    return dispatch('runInQueue', async () => {
      const result: CartAddResult = { clientNotifications: [] }
      const errors = validateProduct(product)

      if (errors.length) {
        result.clientNotifications.push(...notifications.createNotifications({ type: 'error', messages: errors }))

        return result
      }

      const { status, onlineCheckTaskId } = await dispatch('checkProductStatus', { product })

      if (status === 'volatile' && !config.stock.allowOutOfStockInCart) {
        result.clientNotifications.push(notifications.unsafeQuantity())
      }

      if (status === 'out_of_stock') {
        result.clientNotifications.push(notifications.outOfStock())
      }

      if (status !== 'ok' && status !== 'volatile') return result

      let createTask: Task | undefined

      try {
        createTask = await dispatch('create', { ignoreClientItemsCount: true })
      } catch (error) {
        // A failed request for the cart fails the add like a lost connection
        Logger.error(error, 'cart')()
        throw createCartError().error
      }

      if (!getters.getCartToken) throw createCartError(createTask).error

      const existingLine: CartItem | undefined = getters.getCartItems.find((item) => productsEquals(item, product))
      const expectedQty = (existingLine?.qty || 0) + quantity
      const line = isStandardProduct(product) ? undefined : existingLine
      const sent: any = { ...(line || product), onlineStockCheckid: onlineCheckTaskId }
      let savedItem: any
      let refresh: Promise<unknown> | undefined

      try {
        savedItem = await dispatch('sendItemUpdate', {
          cartItem: createCartItemForUpdate(sent, { itemId: line?.server_item_id, qty: line ? expectedQty : quantity }),
          generation,
          isAdd: true
        })

        const savedLine = await dispatch('createSavedLine', { sent, savedItem })
        commit(types.CART_ADD_ITEM, { product: savedLine, sentItemId: line?.server_item_id })
      } catch (error) {
        if (!(error instanceof UnansweredWriteError)) throw error

        // The server can have saved the add. The cart that it returns now tells.
        await dispatch('assertCartIsCurrent', generation)
        const read: CartRead = await dispatch('readCart')

        if (read.status === 'missing') throw createMissingCartError().error

        const confirmedLine: CartItem | undefined = read.status === 'ok'
          ? getters.getCartItems.find((item) => productsEquals(item, product) && item.qty >= expectedQty)
          : undefined

        if (!confirmedLine) throw error

        savedItem = { ...confirmedLine, item_id: confirmedLine.server_item_id }
        refresh = read.refresh
      }

      cartHooksExecutors.afterAddToCart({ cartItem: originalItem, savedItem })
      result.savedItem = savedItem
      result.clientNotifications.push(notifications.productAddedToCart())

      // The read that confirmed the add has already started the refresh
      if (!refresh) {
        ({ refresh } = await dispatch('startCartChangeFollowUp') as CartChangeFollowUp)
      }

      await dispatch('applyPendingCouponAfterRefresh', refresh)

      return result
    })
  },
  async removeItem ({ commit, dispatch, getters, state }, payload): Promise<void> {
    const product = payload.product || payload
    const { cartItem } = cartHooksExecutors.beforeRemoveFromCart({ cartItem: product })
    const generation = state.cartGeneration

    return dispatch('runInQueue', async () => {
      await dispatch('assertCartIsCurrent', generation)

      const line = findCartLine(getters.getCartItems, cartItem) || cartItem
      let task: Task | undefined

      try {
        const deletedItem: any = { sku: line.sku, item_id: line.server_item_id }
        task = await CartService.deleteItem(getters.getCartToken, deletedItem)
      } catch (error) {
        Logger.error(error, 'cart')()
      }

      if (task?.resultCode !== 200) {
        await dispatch('handleWriteFailure', { failure: createCartError(task), generation })
      }

      await dispatch('assertCartIsCurrent', generation)

      commit(types.CART_DEL_ITEM, { product: line })
      cartHooksExecutors.afterRemoveFromCart({ cartItem: line })

      await dispatch('startCartChangeFollowUp')
    })
  },
  /** Saves new options or a new quantity of one line */
  async editItem ({ commit, dispatch, getters, state }, { product, waitForTotalsUpdate = false }): Promise<void> {
    const generation = state.cartGeneration
    const { refresh }: CartChangeFollowUp = await dispatch('runInQueue', async () => {
      const line = findCartLine(getters.getCartItems, product)
      const itemId = line?.server_item_id || product.server_item_id
      const sent: CartItem = {
        ...(line || product),
        qty: product.qty,
        product_option: product.product_option,
        extension_attributes: product.extension_attributes,
        ...(product.giftcard_options ? { giftcard_options: product.giftcard_options } : {})
      }
      const savedItem = await dispatch('sendItemUpdate', {
        cartItem: createCartItemForUpdate(sent, { itemId, qty: sent.qty }),
        generation
      })

      const savedLine = await dispatch('createSavedLine', { sent, savedItem })
      commit(types.CART_UPD_ITEM, { product: savedLine, sentItemId: itemId })

      return dispatch('startCartChangeFollowUp')
    })

    if (waitForTotalsUpdate) {
      await refresh
    }
  }
}

export default itemActions
