import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import { isServer } from '@vue-storefront/core/helpers'
import { StorageManager } from '@vue-storefront/core/lib/storage-manager'
import { CartService } from '@vue-storefront/core/data-resolver'
import i18n from '@vue-storefront/i18n'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { watch } from 'vue'
import { cartHooksExecutors } from '../../hooks'
import { LOCAL_CART_DATA_LOADED_EVENT } from '../../types/local-cart-data-loaded.event'

const synchronizeActions = {
  async load ({ commit, dispatch, state }) {
    // The stored copy can be older than the store, which other tabs keep up to date
    if (isServer || state.isLocalDataLoaded) return

    dispatch('setDefaultCheckoutMethods')
    const storedItems = await StorageManager.get('cart').getItem('current-cart')
    commit(types.CART_LOAD_CART, storedItems)
    const restore = dispatch('loadCartDataFromLocalStorage')

    cartHooksExecutors.afterLoad(storedItems)
    await restore
  },
  async loadCartDataFromLocalStorage ({ commit }) {
    const cartStorage = StorageManager.get('cart')
    const pendingCouponCode = await cartStorage.getItem('pending-coupon-code')

    if (pendingCouponCode) {
      commit(types.CART_SET_PENDING_COUPON, pendingCouponCode)
    }

    const totals = await cartStorage.getItem('current-totals')
    const token = await cartStorage.getItem('current-cart-token')

    if (token) {
      commit(types.CART_LOAD_CART_SERVER_TOKEN, token)
      Logger.info('Cart token received from cache.', 'cache', token)()

      if (totals?.cartId === token) {
        commit(types.SET_DISPLAY_TOTALS, totals)
      }
    }

    commit(types.CART_SET_LOCAL_DATA_LOADED, true);
    EventBus.$emit(LOCAL_CART_DATA_LOADED_EVENT);
  },
  async synchronizeCart ({ commit, dispatch, getters, rootGetters }) {
    if (rootGetters['user/getUserToken']) {
      return dispatch('connect');
    }

    if (getters.getCartToken) {
      await dispatch('pullServerCart');
    } else if (getters.getCartItems.length) {
      // Without a cart on the server there is nothing that these items could belong to
      commit(types.CART_SET_ITEMS, { items: [] })
    }

    return dispatch('create');
  },
  // Cart changes and cart reads run one at a time, in the order in which they were requested
  runInQueue ({ commit, state }, operation: () => Promise<unknown>): Promise<any> {
    const outcome = (state.syncPromise || Promise.resolve()).then(operation)
    const release = () => {
      if (state.syncPromise === tail) {
        commit(types.SET_SYNC_PROMISE, null)
        commit(types.SET_IS_CART_SYNCING, false)
      }
    }
    // The queue continues after a failed operation
    const tail: Promise<unknown> = outcome.then(release, release)

    commit(types.SET_IS_CART_SYNCING, true)
    commit(types.SET_SYNC_PROMISE, tail)

    return outcome
  },
  async waitForCartSync ({ state }) {
    while (state.syncPromise) {
      await state.syncPromise
    }
  },
  async waitForStartup ({ state }) {
    try {
      await state.startupPromise
    } catch {
      // Startup settlement, rather than success, is the contract for callers.
    }
  },
  async waitForConnections ({ state }) {
    while (state.connectionPromises.length) {
      await Promise.all(state.connectionPromises.map(promise => promise.catch(() => undefined)))
    }
  },
  async waitForIdle ({ getters, dispatch, state }) {
    const isBusy = () => getters.isCartBusy
    do {
      await dispatch('waitForConnections')
      await dispatch('waitForCartSync')
      if (isBusy()) {
        await new Promise<void>(resolve => {
          const stop = watch(isBusy, busy => { if (!busy) { stop(); resolve() } })
        })
      }
    } while (state.connectionPromises.length || isBusy())
  },
  async trackConnection ({ commit }, operation: () => Promise<unknown>) {
    let release: () => void = () => undefined
    const settled = new Promise<void>(resolve => { release = resolve })
    commit(types.ADD_CONNECTION_PROMISE, settled)
    try {
      return await operation()
    } finally {
      commit(types.REMOVE_CONNECTION_PROMISE, settled)
      release()
    }
  },
  async stockSync ({ dispatch }, stockTask) {
    const product = { sku: stockTask.product_sku }

    const cartItem = await dispatch('getItem', { product })

    if (!cartItem || stockTask.result.code === 'ENOTFOUND') return

    if (!stockTask.result.is_in_stock) {
      dispatch('updateItem', {
        product: { errors: { stock: i18n.t('Out of the stock!') }, sku: stockTask.product_sku, is_in_stock: false }
      })

      return
    }

    dispatch('updateItem', {
      product: { info: { stock: i18n.t('In stock!') }, sku: stockTask.product_sku, is_in_stock: true }
    })
    EventBus.$emit('cart-after-itemchanged', { item: cartItem })
  },
  async pullEstimatedShipments ({ dispatch, commit, state }): Promise<any> {
    const generation = state.cartGeneration
    const { result, resultCode } = await CartService.getItems();

    if (generation !== state.cartGeneration) {
      return;
    }

    if (resultCode === 404) {
      return dispatch('clear', { disconnect: true });
    }

    if (resultCode !== 200) {
      return;
    }

    result.forEach((item) => {
      const sku = item.product_type === 'bundle'
        ? item.sku.split('-')[0]
        : item.sku;

      item.sku = sku;

      commit(types.CART_UPDATE_ITEM_ESTIMATED_SHIPMENT, item);
    });
  }
}

export default synchronizeActions
