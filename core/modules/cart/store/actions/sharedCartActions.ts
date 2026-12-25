import { isServer } from '@vue-storefront/core/helpers'
import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'

import CartState from '../../types/CartState'
import { getStoredCartKeys } from '../../helpers/get-local-storage-items.function'

export const SHARED_CART_CHECK_DELAY = 1000

interface SharedCartCheck {
  // Changes from other tabs that the server has not confirmed to this tab yet
  isDue: boolean,
  timer?: ReturnType<typeof setTimeout>
}

const sharedCartChecks = new WeakMap<CartState, SharedCartCheck>()

function getSharedCartCheck (state: CartState): SharedCartCheck {
  let check = sharedCartChecks.get(state)

  if (!check) {
    check = { isDue: false }
    sharedCartChecks.set(state, check)
  }

  return check
}

const isTabHidden = (): boolean => isServer || document.visibilityState === 'hidden'

const sharedCartActions = {
  /** Confirms the changes that another tab made, once per burst. A hidden tab waits until it is opened. */
  scheduleSharedCartCheck ({ dispatch, state }) {
    const check = getSharedCartCheck(state)
    check.isDue = true
    clearTimeout(check.timer)

    if (!isTabHidden()) {
      check.timer = setTimeout(() => dispatch('runSharedCartCheck'), SHARED_CART_CHECK_DELAY)
    }
  },
  /** Data of another tab arrived while a request of this tab runs. Its answer can be older, so it is asked again. */
  restartRunningWork ({ commit, dispatch, getters }) {
    if (!getters.isCartBusy) return

    commit(types.START_TOTALS_REFRESH)
    dispatch('requestCartRead')
  },
  runSharedCartCheck ({ dispatch, getters, state }): Promise<unknown> | undefined {
    const check = getSharedCartCheck(state)
    clearTimeout(check.timer)

    if (!check.isDue || isTabHidden()) return

    check.isDue = false

    if (!getters.getCartToken) return

    return dispatch('requestCartRead', { isConfirmation: true })
  },
  /** Run when the tab is opened again and when the browser is online again */
  async checkSharedCart ({ commit, dispatch, state }, { isOnline = false }: { isOnline?: boolean } = {}) {
    const check = getSharedCartCheck(state)

    if (isOnline) {
      check.isDue = true
      // Changes can have been lost while offline, so the next read is a full one
      commit(types.SET_CART_READ_DUE, true)
    }

    if (isTabHidden()) return

    // A suspended tab can have missed changes, and `StorageManager` returns its own copy from memory
    // The storage listener takes the values over without writing them back
    getStoredCartKeys().forEach((key) => window.dispatchEvent(new StorageEvent('storage', { key })))

    await dispatch('runSharedCartCheck')
  }
}

export default sharedCartActions
