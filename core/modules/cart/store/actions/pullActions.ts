import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import { isServer } from '@vue-storefront/core/helpers'
import { StorageManager } from '@vue-storefront/core/lib/storage-manager'
import { CartService } from '@vue-storefront/core/data-resolver'
import i18n from '@vue-storefront/i18n'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { SearchQuery } from 'storefront-query-builder'
import { watch } from 'vue'
import { cartHooksExecutors } from '../../hooks'
import { LOCAL_CART_DATA_LOADED_EVENT } from '../../types/local-cart-data-loaded.event'
import CartItem from '../../types/CartItem'
import CartState from '../../types/CartState'
import SavedCartItem from '../../types/SavedCartItem'
import Task from '@vue-storefront/core/lib/sync/types/Task'
import prepareProductsToAdd from '../../helpers/prepareProductsToAdd'
import { holdCartUpdate, runCartRequest } from './cart-request'
import { isCartNotFoundError } from '../../helpers/is-cart-not-found-error'
import { toCartLine } from '../../helpers/to-cart-line.function'

// A caller that is a tracked connection waits only for those registered before it. Waiting for itself,
// or for a later one that can be waiting for it, would never end.
const getConnectionsBefore = ({ connectionPromises }: CartState, ownConnection?: Promise<unknown>) => {
  const ownIndex = connectionPromises.indexOf(ownConnection as Promise<unknown>)

  return ownIndex === -1 ? connectionPromises : connectionPromises.slice(0, ownIndex)
}

const pullActions = {
  async load ({ commit, dispatch }) {
    if (isServer) return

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
        commit(types.SET_STORED_TOTALS, totals)
      }
    }

    commit(types.CART_SET_LOCAL_DATA_LOADED, true);
    EventBus.$emit(LOCAL_CART_DATA_LOADED_EVENT);
  },
  async loadServerCart ({ dispatch, rootGetters }) {
    if (rootGetters['user/getUserToken']) {
      return dispatch('connect');
    }

    await dispatch('pullServerCart');

    return dispatch('create');
  },
  /** Resolves to `true` when the list has the lines of the server */
  async pullServerCart (context): Promise<boolean> {
    const { commit, dispatch, getters } = context

    if (!getters.canUpdateMethods) return false

    let refresh: Promise<unknown> | undefined

    const isLoaded = await holdCartUpdate(context, async () => {
      // The quote can have changed, so express payment waits for new totals also when the pull fails
      commit(types.SET_TOTALS_SYNC_REQUIRED)

      let requestedItems: CartItem[]
      let task: Task | null | undefined

      // A change that is confirmed meanwhile can be missing from the response, so the pull runs again
      do {
        requestedItems = getters.getCartItems
        task = await runCartRequest(context, async () => {
          const response = await CartService.getItems()

          return response.resultCode === 200
            ? { ...response, result: await dispatch('buildCartLines', response.result) }
            : response
        })
      } while (task?.resultCode === 200 && getters.getCartItems !== requestedItems)

      if (task && isCartNotFoundError(task)) await dispatch('clear')
      if (task?.resultCode !== 200) return false

      const items = task.result as CartItem[]
      const isEmptied = !items.length && getters.getCartItems.length
      commit(types.CART_SET_ITEMS, { items })

      if (isEmptied) {
        EventBus.$emit('cart-after-delete', { items })
      }

      refresh = dispatch('refreshAfterChange', { isPull: true })

      return true
    })

    await refresh

    return isLoaded
  },
  /** The server does not return product data. Without it, a line keeps its stored data or shows what the server sent. */
  async buildCartLines ({ dispatch, getters, rootGetters }, serverItems: SavedCartItem[]): Promise<CartItem[]> {
    // Magento returns a joined SKU for a bundle
    const items = serverItems.map((item) => ({
      ...item,
      sku: item.product_type === 'bundle' ? item.sku.split('-')[0] : item.sku
    }))
    // A variant is also a simple product of its own, which lacks the configurable options and the parent SKU
    const skus = Array.from(new Set(items.filter((item) => item.product_type !== 'configurable').map(({ sku }) => sku)))

    let products: Record<string, CartItem> = {}

    // Use only products found by this lookup. Cached product-list entries may be incomplete.
    if (skus.length) {
      const query = new SearchQuery().applyFilter({ key: 'sku', value: { 'in': skus } })

      try {
        const { items: foundProducts } = await dispatch('product/findProducts', { query, size: skus.length }, { root: true })
        const productBySku = rootGetters['product/getProductBySkuDictionary']
        products = Object.fromEntries(foundProducts.map(({ sku }) => [sku, productBySku[sku]]))
      } catch (error) {
        Logger.error(error, 'cart')()
      }
    }

    const variants = await Promise.all(items.map(
      (item) => item.product_type === 'configurable' ? dispatch('getProductVariant', { serverItem: item }) : undefined
    ))

    return items.map((item, index) => {
      const product = item.product_type === 'configurable' ? variants[index] : products[item.sku]
      const data = product ||
        getters.getCartItems.find((line) => line.server_item_id === item.item_id) ||
        { sku: item.sku, name: item.name }

      return toCartLine(prepareProductsToAdd(data)[0], item)
    })
  },
  waitForCartUpdate ({ state }): Promise<void> {
    return new Promise((resolve) => {
      const isUpdating = () => state.cartUpdateDepth > 0

      if (!isUpdating()) return resolve()

      const stop = watch(isUpdating, () => { stop(); resolve() })
    })
  },
  async waitForStartup ({ state }) {
    try {
      await state.startupPromise
    } catch {
      // Startup settlement, rather than success, is the contract for callers.
    }
  },
  async waitForConnections ({ state }, ownConnection?: Promise<unknown>) {
    let connections = getConnectionsBefore(state, ownConnection)

    while (connections.length) {
      await Promise.all(connections.map(promise => promise.catch(() => undefined)))
      connections = getConnectionsBefore(state, ownConnection)
    }
  },
  async waitForIdle ({ getters, dispatch, state }, ownConnection?: Promise<unknown>) {
    const isBusy = () => getters.isCartBusy
    do {
      await dispatch('waitForConnections', ownConnection)
      await dispatch('waitForCartUpdate')
      if (isBusy()) {
        await new Promise<void>(resolve => {
          const stop = watch(isBusy, busy => { if (!busy) { stop(); resolve() } })
        })
      }
    } while (getConnectionsBefore(state, ownConnection).length || isBusy())
  },
  async trackConnection ({ commit }, operation: (connection: Promise<unknown>) => Promise<unknown>) {
    let release: () => void = () => undefined
    const settled = new Promise<void>(resolve => { release = resolve })
    commit(types.ADD_CONNECTION_PROMISE, settled)
    try {
      return await operation(settled)
    } finally {
      commit(types.REMOVE_CONNECTION_PROMISE, settled)
      release()
    }
  },
  async stockSync ({ commit, dispatch }, stockTask) {
    const product = { sku: stockTask.product_sku }

    const cartItem = await dispatch('getItem', { product })

    if (!cartItem || stockTask.result.code === 'ENOTFOUND') return

    if (!stockTask.result.is_in_stock) {
      commit(types.CART_UPD_ITEM_PROPS, {
        product: { errors: { stock: i18n.t('Out of the stock!') }, sku: stockTask.product_sku, is_in_stock: false }
      })

      return
    }

    commit(types.CART_UPD_ITEM_PROPS, {
      product: { info: { stock: i18n.t('In stock!') }, sku: stockTask.product_sku, is_in_stock: true }
    })
    EventBus.$emit('cart-after-itemchanged', { item: cartItem })
  },
  async pullEstimatedShipments ({ dispatch, commit, getters }): Promise<any> {
    const requestedCartToken = getters.getCartToken
    const { result, resultCode } = await CartService.getItems();

    if (getters.getCartToken !== requestedCartToken) return

    if (resultCode === 404) {
      return dispatch('clear');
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

export default pullActions
