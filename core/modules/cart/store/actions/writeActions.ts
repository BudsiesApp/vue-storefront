import isUndefined from 'lodash-es/isUndefined'
import omitBy from 'lodash-es/omitBy'

import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import { CartService } from '@vue-storefront/core/data-resolver'
import Task from '@vue-storefront/core/lib/sync/types/Task'

import CartItem from '../../types/CartItem'
import {
  CartRequestFailure,
  createCartError,
  createMissingCartError,
  UnansweredWriteError
} from '../../helpers/create-cart-error.function'
import { getServerItemFields } from '../../helpers/get-server-item-fields.function'
import { updateClientItemProductData } from '../../helpers/update-client-item-product-data.function'

export interface CartChangeFollowUp {
  // The totals refresh that the change started
  refresh?: Promise<unknown>
}

const writeActions = {
  /** A change of a cart that was replaced meanwhile ends with an error and touches nothing */
  assertCartIsCurrent ({ state }, generation: number) {
    if (state.cartGeneration !== generation) throw createMissingCartError().error
  },
  /** Sends one `update`. Returns the saved item. */
  async sendItemUpdate ({ dispatch, getters }, { cartItem, generation, isAdd }: {
    cartItem: CartItem, generation: number, isAdd?: boolean
  }) {
    await dispatch('assertCartIsCurrent', generation)
    let task: Task | undefined

    try {
      task = await CartService.updateItem(getters.getCartToken, cartItem)
    } catch (error) {
      Logger.error(error, 'cart')()
    }

    if (task?.resultCode === 200 && task.result?.item_id) {
      await dispatch('assertCartIsCurrent', generation)

      return task.result
    }

    await dispatch('handleWriteFailure', { failure: createCartError(task), generation, isAdd })
  },
  /** Throws the error of a failed change and recovers the current cart */
  async handleWriteFailure ({ dispatch, state }, { failure, generation, isAdd }: {
    failure: CartRequestFailure, generation: number, isAdd?: boolean
  }): Promise<never> {
    // Nothing is recovered when the cart was replaced while the request ran
    if (state.cartGeneration !== generation) {
      throw failure.error
    }

    if (failure.isCartMissing) {
      await dispatch('clear', { disconnect: true })

      throw failure.error
    }

    // An add without an answer reads the cart itself, to learn if it was saved
    if (!(isAdd && failure.error instanceof UnansweredWriteError)) {
      // Queued behind the running operation, so it is not awaited here
      dispatch('requestCartRead')
    }

    throw failure.error
  },
  /** Builds the cart line from the sent product and the saved item */
  async createSavedLine ({ rootGetters }, { sent, savedItem }: { sent: CartItem, savedItem: any }) {
    const fields = getServerItemFields(savedItem)
    const line: any = {
      ...sent,
      ...fields,
      sku: sent.sku,
      // The server leaves some of these out when the customization state is empty
      extension_attributes: { ...sent.extension_attributes, ...omitBy(fields.extension_attributes, isUndefined) }
    }
    const product = rootGetters['product/getProductBySkuDictionary'][line.sku]

    return product ? updateClientItemProductData(line, product) : line
  },
  /** Starts the follow-up of a confirmed change. It runs inside the queued operation of the change. */
  async startCartChangeFollowUp ({ commit, dispatch, getters, state }): Promise<CartChangeFollowUp> {
    commit(types.SET_TOTALS_SYNC_REQUIRED)
    commit(types.SET_TOTALS_ITEMS_CORRECTED, false)

    if (state.isCartReadDue) {
      dispatch('requestCartRead')
    }

    if (!getters.getCartItems.length) {
      await dispatch('clearTotals')

      return {}
    }

    // The refresh must not turn a confirmed change into a failed one
    return {
      refresh: dispatch('syncTotals', { forceServerSync: true }).catch((error) => Logger.error(error, 'cart')())
    }
  },
  /** An empty cart has no totals, and a running refresh must not restore them */
  clearTotals ({ commit }) {
    commit(types.START_TOTALS_REFRESH)
    commit(types.CART_RESET_TOTALS_SYNC)
  }
}

export default writeActions
