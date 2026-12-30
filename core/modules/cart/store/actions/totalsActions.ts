import type { Commit } from 'vuex'
import type Task from 'core/lib/sync/types/Task'
import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import { CartService } from '@vue-storefront/core/data-resolver'
import {
  preparePaymentMethodsToSync,
  prepareShippingInfoForUpdateTotals,
  createOrderData,
  createShippingInfoData,
  getAvailableShippingMethod
} from '@vue-storefront/core/modules/cart/helpers'
import getDefaultShippingDetails from '@vue-storefront/core/modules/checkout/helpers/default-shipping-details.factory'
import { createShippingLookupCart } from '../../helpers/create-shipping-lookup-context.function'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { isCartNotFoundError } from '../../helpers/is-cart-not-found-error'
import { createTotalsItemUpdate } from '../../helpers/create-totals-item-update.function'
import { hasUsablePaymentTotals } from '../../helpers/has-usable-payment-totals'

// Analytics waits through methods preparation and response application, not just the totals request.
async function holdTotalsSyncing<T> (commit: Commit, task: () => Promise<T>): Promise<T> {
  commit(types.START_TOTALS_SYNC);

  try {
    return await task();
  } finally {
    commit(types.FINISH_TOTALS_SYNC);
  }
}

interface SaveRequestOptions {
  methodsData?: any,
  // For a submitted address: send it also when no shipping method is loaded.
  requiresSave?: boolean
}

// The request that saves the checkout addresses and returns the payment methods and totals.
function createSaveRequest (
  { getters, rootGetters }: { getters: any, rootGetters: any },
  { methodsData, requiresSave = false }: SaveRequestOptions
) {
  const shippingDetails = rootGetters['checkout/getShippingDetails'];
  const shippingMethods = rootGetters['checkout/getShippingMethods'];
  // A cart without physical items has no shipping method. Magento still validates its shipping address,
  // which the shopper cannot edit, so nothing but the country is sent.
  const isVirtualCart = getters.isVirtualCart;

  const shippingMethodsData = methodsData || createOrderData({
    shippingDetails: isVirtualCart
      ? { ...getDefaultShippingDetails(), country: shippingDetails.country }
      : shippingDetails,
    shippingMethods,
    paymentMethods: rootGetters['checkout/getPaymentMethods'],
    paymentDetails: rootGetters['checkout/getPaymentDetails']
  });

  if (!shippingMethodsData.country) return;

  const availableShippingMethod = isVirtualCart ? undefined : getAvailableShippingMethod(
    shippingDetails.shippingCarrier,
    shippingDetails.shippingMethod,
    shippingMethods
  );

  const addressInformation: { billingAddress?: unknown } = createShippingInfoData({
    ...shippingMethodsData,
    carrier_code: availableShippingMethod?.carrier_code,
    method_code: availableShippingMethod?.method_code
  });

  // Before the Billing step the store can hold a billing address that Magento rejected and the shopper
  // cannot edit there.
  if (rootGetters['checkout/isBillingStepAhead']) delete addressInformation.billingAddress;

  return {
    addressInformation,
    hasShippingInformation: requiresSave || isVirtualCart || !!availableShippingMethod
  };
}

const totalsActions = {
  async getTotals ({ commit }, { addressInformation, hasShippingInformation }) {
    commit(types.SET_IS_TOTALS_SYNCING, true);

    try {
      if (hasShippingInformation) {
        const response = await CartService.setShippingInfo(addressInformation);
        return response;
      }

      const response = await CartService.getTotals();
      return response;
    } finally {
      commit(types.SET_IS_TOTALS_SYNCING, false);
    }
  },
  // Resolves with the response of the request, or with nothing when none was sent or the cart was replaced.
  async overrideServerTotals (
    { commit, state, getters, rootGetters, dispatch },
    { addressInformation, hasShippingInformation, refresh, updatesLookupContext = false }
  ): Promise<Task | undefined> {
    if (!refresh) {
      commit(types.START_TOTALS_REFRESH)
      refresh = { id: state.totalsRefreshId, cartToken: getters.getCartToken }
    }

    // Refreshes can overlap and their responses can arrive in any order. The refresh that started last decides
    // the totals: the response or the failure of an older one must neither overwrite them nor invalidate them.
    const refreshId = refresh.id
    const isSuperseded = () => state.totalsRefreshId !== refreshId
    // The answer is about the cart that was requested. When another cart replaced it in the meantime, for example
    // after a reconnect, applying it would give the current cart the totals of an old one, and clearing would
    // discard the current cart for the sake of an old one.
    const requestedCartToken = refresh.cartToken
    const isCartReplaced = () => getters.getCartToken !== requestedCartToken
    const isOutdated = () => isSuperseded() || isCartReplaced()

    return holdTotalsSyncing<Task | undefined>(commit, async () => {
      if (isOutdated()) return
      const requestedCart = createShippingLookupCart(state)
      let task: Task
      try {
        task = await dispatch('getTotals', { addressInformation, hasShippingInformation })
      } catch (error) {
        if (!isOutdated()) commit(types.SET_TOTALS_REFRESH_FAILED, true)
        throw error
      }
      const { resultCode, result } = task;

      if (isCartNotFoundError(task)) {
        if (isCartReplaced()) {
          Logger.info('Ignoring the cart-not-found response of a replaced cart.', 'cart')()

          return
        }

        await dispatch('clear');

        return task;
      }

      if (isOutdated()) {
        Logger.info('Ignoring the totals response of a superseded refresh or a replaced cart.', 'cart')()

        return isCartReplaced() ? undefined : task
      }

      if (resultCode === 200) {
        const platformTotals = result?.totals ?? result
        if (!hasUsablePaymentTotals(platformTotals) || !Array.isArray(platformTotals.items)) {
          commit(types.SET_TOTALS_REFRESH_FAILED, true)
          return task
        }
        const itemsAfterPlatformTotals = prepareShippingInfoForUpdateTotals(platformTotals.items)

        // Totals of another cart, for example from another tab, can be applied while a lookup or a save is
        // pending. The rates of the lookup are then outdated, and a response about the earlier cart must not
        // replace those totals: the order would differ from the cart that the payment provider reads.
        const lookupContext = state.shippingMethodsLookupContext
        const appliedCart = createShippingLookupCart(state)
        const isLookupCurrent = lookupContext?.cart === appliedCart
        const isResponseStale = appliedCart !== requestedCart &&
          appliedCart !== createShippingLookupCart({ itemsAfterPlatformTotals, platformTotals })

        // Line prices, totals and the sync date are applied in one go: nothing can wait between them, so no
        // newer refresh and no reconnect can start while only a part of the response is applied.
        if (!isResponseStale) {
          Logger.info('Overriding server totals. ', 'cart', platformTotals)()

          for (let key of Object.keys(itemsAfterPlatformTotals)) {
            const product = createTotalsItemUpdate(itemsAfterPlatformTotals[key], getters.getCartItems)
            commit(types.CART_UPD_ITEM_PROPS, { product })
          }

          commit(types.CART_UPD_TOTALS, { itemsAfterPlatformTotals, platformTotals, platformTotalSegments: platformTotals.total_segments })
        }

        commit(types.CART_SET_TOTALS_SYNC)
        commit(types.SET_TOTALS_REFRESH_FAILED, false)

        if (!isLookupCurrent) {
          commit(types.SET_SHIPPING_METHODS_LOOKUP_CONTEXT, null)
        } else if (updatesLookupContext) {
          commit(types.SET_SHIPPING_METHODS_LOOKUP_CONTEXT, { ...lookupContext, cart: createShippingLookupCart(state) })
        }

        // we received payment methods as a result of this call, updating state
        if (result.payment_methods && getters.canUpdateMethods) {
          const { uniqueBackendMethods, paymentMethods } = preparePaymentMethodsToSync(
            result.payment_methods.map(method => ({ ...method, is_server_method: true })),
            rootGetters['checkout/getNotServerPaymentMethods']
          )
          dispatch('checkout/replacePaymentMethods', paymentMethods, { root: true })
          EventBus.$emit('set-unique-payment-methods', uniqueBackendMethods)
        }

        return task
      }

      commit(types.SET_TOTALS_REFRESH_FAILED, true)
      Logger.error(result, 'cart')()

      return task
    });
  },
  async fetchTotals (
    { dispatch, getters, rootGetters },
    options: { requiresSave?: boolean } = {}
  ): Promise<Task | undefined> {
    const saveRequest = createSaveRequest({ getters, rootGetters }, options);

    if (saveRequest) {
      return dispatch('overrideServerTotals', saveRequest);
    }
  },
  async syncTotals (
    { commit, dispatch, getters, rootGetters, state },
    payload: { forceServerSync: boolean, methodsData?: any } = { forceServerSync: false, methodsData: null }
  ): Promise<Task | undefined> {
    const methodsData = payload ? payload.methodsData : null
    const isTotalsSyncNeeded = () => getters.canSyncTotals && (getters.isTotalsSyncRequired || payload.forceServerSync)

    let refresh: { id: number, cartToken: string } | undefined
    const pullMethodsAndSyncTotals = async () => {
      await dispatch('pullMethods', { forceServerSync: payload.forceServerSync })

      if (isTotalsSyncNeeded()) {
        const saveRequest = createSaveRequest({ getters, rootGetters }, { methodsData })

        if (saveRequest) {
          return dispatch('overrideServerTotals', { ...saveRequest, refresh, updatesLookupContext: true })
        }

        Logger.error('Please do set the tax.defaultCountry in order to calculate totals', 'cart')()
      }
    }

    // Include the methods pull in the busy span, even before the totals request starts.
    if (isTotalsSyncNeeded()) {
      commit(types.START_TOTALS_REFRESH)
      refresh = { id: state.totalsRefreshId, cartToken: getters.getCartToken }
      return holdTotalsSyncing(commit, async () => {
        try {
          return await pullMethodsAndSyncTotals()
        } catch (error) {
          if (refresh && state.totalsRefreshId === refresh.id && getters.getCartToken === refresh.cartToken) {
            commit(types.SET_TOTALS_REFRESH_FAILED, true)
          }
          throw error
        }
      })
    }

    return pullMethodsAndSyncTotals()
  },
  /** An empty cart has no totals, and a running refresh must not restore them */
  clearTotals ({ commit }) {
    commit(types.START_TOTALS_REFRESH)
    commit(types.CART_RESET_TOTALS_SYNC)
  },
  async refreshAfterChange (
    { commit, dispatch, getters },
    // `fetchTotals` saves without a lookup, for a caller that has loaded shipping methods.
    { isPull = false, refreshAction = 'syncTotals' } = {}
  ) {
    commit(types.SET_TOTALS_SYNC_REQUIRED)

    // The server rejects the totals requests for an empty cart
    if (!getters.getCartItems.length) return dispatch('clearTotals')

    try {
      await dispatch(refreshAction, { forceServerSync: true })
    } catch (error) {
      Logger.error(error, 'cart')()
    }

    // Only a successful refresh tells if the cart already has a coupon
    if (!getters.isTotalsSyncRequired) {
      await dispatch('applyPendingCouponInCartTransaction')
    }

    if (isPull || getters.isTotalsSyncRequired || getters.isCartBusy) return

    // Fresh totals differ from the cart when another device added or removed an item.
    // A line without product details gets them once the catalog has them again.
    if (getters.hasTotalsItemsMismatch || getters.hasItemsWithoutProductDetails) {
      await dispatch('pullServerCart')
    }
  },
  async refreshTotals ({ dispatch }, payload) {
    Logger.warn('The "cart/refreshTotals" action is deprecated and will not be supported with the Vue Storefront 1.11', 'cart')()
    await dispatch('syncTotals', payload)
  }
}

export default totalsActions
