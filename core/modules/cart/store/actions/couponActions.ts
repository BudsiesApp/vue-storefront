import { CartService } from '@vue-storefront/core/data-resolver'
import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { IS_COUPON_PROCESSING } from '../getter-types'

const couponActions = {
  async applyPendingCouponInCartTransaction ({ getters, commit, dispatch }, { skipTotalsUpdate = false } = {}) {
    const couponCode = getters.getPendingCouponCode

    // Without a successful refresh it is not known if the cart already has a coupon
    if (!couponCode || !getters.getLastTotalsSyncDate || getters.getCoupon || getters[IS_COUPON_PROCESSING]) {
      return false
    }

    try {
      const task = await dispatch('applyCoupon', { couponCode, silent: true, skipTotalsUpdate })

      if (!task || task.resultCode !== 200) {
        return false
      }

      commit(types.CART_SET_PENDING_COUPON, null)

      return true
    } catch (error) {
      return false
    }
  },
  /** Applies a pending coupon before the entry refresh of checkout, without a refresh of its own */
  async applyPendingCouponAtCheckout ({ getters, dispatch }): Promise<boolean> {
    if (!getters.getPendingCouponCode) return false

    // A refresh that runs meanwhile can save the cart over the coupon
    await dispatch('waitForIdle')

    return dispatch('runInQueue', () => dispatch('applyPendingCouponInCartTransaction', { skipTotalsUpdate: true }))
  },
  async removeCoupon ({ commit, getters, dispatch }, { sync = true } = {}) {
    if (getters.canSyncTotals) {
      commit(types.SET_IS_COUPON_PROCESSING, true);
      try {
        const { result } = await CartService.removeCoupon()

        if (result && sync) {
          await dispatch('syncTotals', { forceServerSync: true })

          return result
        }
      } finally {
        commit(types.SET_IS_COUPON_PROCESSING, false);
      }
    }
  },
  async applyCoupon ({ getters, dispatch, commit }, { couponCode, silent = false, skipTotalsUpdate = false }: {couponCode: string, silent: boolean, skipTotalsUpdate?: boolean}) {
    if (couponCode && getters.canSyncTotals) {
      commit(types.SET_IS_COUPON_PROCESSING, true);
      try {
        const task = await CartService.applyCoupon(couponCode, silent)

        if (task.result && !skipTotalsUpdate) {
          await dispatch('syncTotals', { forceServerSync: true })
        }

        return task;
      } finally {
        commit(types.SET_IS_COUPON_PROCESSING, false);
      }
    }
  }
}

export default couponActions
