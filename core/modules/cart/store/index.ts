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
    displayTotals: null,
    pendingQuantities: {},
    cartGeneration: 0,
    isCartReadDue: false,
    isTotalsItemsCorrected: false,
    cartServerLastTotalsSyncDate: 0,
    cartItems: [], // TODO: check if it's properly namespaced
    connectBypassCount: 0,
    isAddingToCart: false,
    isLocalDataLoaded: false,
    productDiscountedPrice: {},
    isShippingMethodsSyncing: false,
    isShippingMethodsSyncingError: false,
    shippingMethodsLookupId: 0,
    isCartSyncing: false,
    syncPromise: null,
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
