import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import i18n from '@vue-storefront/i18n'
import ServerError from 'src/modules/shared/types/server-error'

import CartItem from '../../types/CartItem'
import CartState from '../../types/CartState'
import createCartItemForUpdate from '../../helpers/createCartItemForUpdate'
import { getPendingQuantityKey } from '../../helpers/cart-line.function'

export const CHANGE_QUANTITY_DELAY = 1000

const quantityTimers = new WeakMap<CartState, Map<string, ReturnType<typeof setTimeout>>>()

function getTimers (state: CartState): Map<string, ReturnType<typeof setTimeout>> {
  if (!quantityTimers.has(state)) quantityTimers.set(state, new Map())

  return quantityTimers.get(state) as Map<string, ReturnType<typeof setTimeout>>
}

const quantityActions = {
  /** Records the new quantity of a line and sends it after a delay without further changes */
  updateQuantity ({ commit, dispatch, state }, { product, qty }: { product: CartItem, qty: number }) {
    const key = getPendingQuantityKey(product)
    const timers = getTimers(state)

    commit(types.SET_PENDING_QUANTITY, { key, qty })
    clearTimeout(timers.get(key))
    timers.set(key, setTimeout(() => dispatch('submitPendingQuantity', key), CHANGE_QUANTITY_DELAY))
  },
  submitPendingQuantity ({ dispatch, state }, key: string): Promise<unknown> {
    const timers = getTimers(state)

    clearTimeout(timers.get(key))
    timers.delete(key)

    return dispatch('writeQuantity', key)
  },
  /** Sends the waiting quantities now and resolves when every sent one has finished */
  async flushPendingQuantities ({ dispatch, state }): Promise<void> {
    Array.from(getTimers(state).keys()).forEach((key) => dispatch('submitPendingQuantity', key))
    await dispatch('waitForCartSync')
  },
  async writeQuantity ({ commit, dispatch, getters, state }, key: string): Promise<void> {
    const pending = state.pendingQuantities[key]

    if (!pending) return

    const generation = state.cartGeneration

    try {
      await dispatch('runInQueue', async () => {
        const line = getters.getCartItems.find((item) => getPendingQuantityKey(item) === key)

        if (!line) return

        const savedItem = await dispatch('sendItemUpdate', {
          cartItem: createCartItemForUpdate(line, { itemId: line.server_item_id, qty: pending.qty }),
          generation
        })

        const savedLine = await dispatch('createSavedLine', { sent: line, savedItem })
        commit(types.REMOVE_PENDING_QUANTITY, key)
        commit(types.CART_UPD_ITEM, { product: savedLine, sentItemId: line.server_item_id })

        await dispatch('startCartChangeFollowUp')
      })
    } catch (error) {
      commit(types.REMOVE_PENDING_QUANTITY, key)

      if (error instanceof ServerError) {
        // The row that changed the quantity can be gone, so the store reports the error
        await dispatch('notification/spawnNotification', {
          type: 'danger',
          message: error.message,
          action1: { label: i18n.t('OK') }
        }, { root: true })
      } else {
        Logger.error(error, 'cart')()
      }
    }
  }
}

export default quantityActions
