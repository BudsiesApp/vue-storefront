import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import i18n from '@vue-storefront/i18n'

import CartItem from '../../types/CartItem'
import { IS_CART_UPDATING } from '../getter-types'
import { holdCartUpdate } from './cart-request'

export const CHANGE_QUANTITY_DELAY = 1000

let quantityTimer: ReturnType<typeof setTimeout> | undefined

const quantityActions = {
  updateQuantity ({ commit, dispatch }, { product, qty }: { product: CartItem, qty: number }) {
    commit(types.SET_PENDING_QUANTITY, { itemId: product.server_item_id, qty })
    clearTimeout(quantityTimer)
    quantityTimer = setTimeout(() => dispatch('flushPendingQuantities'), CHANGE_QUANTITY_DELAY)
  },
  /** Sends the waiting quantities now and resolves when they are sent */
  async flushPendingQuantities (context): Promise<void> {
    const { commit, dispatch, getters, state } = context
    clearTimeout(quantityTimer)

    while (getters[IS_CART_UPDATING]) {
      await dispatch('waitForCartUpdate')
    }

    const waiting = Object.entries(state.pendingQuantities)

    let isSaved = false

    for (const [itemId, qty] of waiting) {
      const line = getters.getCartItems.find((item) => String(item.server_item_id) === itemId)

      try {
        if (line) {
          await holdCartUpdate(context, () => dispatch('saveItem', { product: line, itemId: line.server_item_id, qty }))
          isSaved = true
        }
      } catch (error) {
        // The row that changed the quantity can be gone, so the store reports the error
        dispatch('notification/spawnNotification', {
          type: 'danger',
          message: (error as Error).message,
          action1: { label: i18n.t('OK') }
        }, { root: true })
      }

      commit(types.REMOVE_PENDING_QUANTITY, itemId)
    }

    if (isSaved) dispatch('refreshAfterChange')
  }
}

export default quantityActions
