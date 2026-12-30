import { Module } from 'vuex'
import actions from './actions'
import getters from './getters'
import mutations from './mutations'
import CartState from '../types/CartState'

export const cartStore: Module<CartState, any> = {
  namespaced: true,
  state: () => ({
    isMicrocartOpen: false,
    itemsAfterPlatformTotals: {},
    platformTotals: null,
    platformTotalSegments: null,
    cartIsLoaded: false,
    cartServerToken: '', // server side ID to synchronize with Backend (for example Magento)
    pendingCouponCode: null,
    shipping: [],
    payment: [],
    isTotalsSyncRequired: false,
    storedTotals: null,
    pendingQuantities: {},
    cartServerLastTotalsSyncDate: 0,
    cartItems: [], // TODO: check if it's properly namespaced
    connectBypassCount: 0,
    isLocalDataLoaded: false,
    productDiscountedPrice: {},
    isShippingMethodsSyncing: false,
    isShippingMethodsSyncingError: false,
    shippingMethodsLookupId: 0,
    shippingMethodsLookupContext: null,
    cartUpdateDepth: 0,
    startupPromise: null,
    connectionPromises: [],
    isTotalsSyncing: false,
    totalsSyncDepth: 0,
    totalsRefreshId: 0,
    hasTotalsRefreshFailed: false,
    isPaymentMethodsSyncing: false,
    isCouponProcessing: false,
    exchangeRate: 1
  }),
  getters,
  actions,
  mutations
}
