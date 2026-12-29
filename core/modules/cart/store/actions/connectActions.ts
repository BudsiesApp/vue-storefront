import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import config from 'config'
import { CartService } from '@vue-storefront/core/data-resolver'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import Task from '@vue-storefront/core/lib/sync/types/Task'

const connectActions = {
  toggleMicrocart ({ commit }) {
    commit(types.CART_TOGGLE_MICROCART)
  },
  /**
   * It will always clear cart items on frontend.
   * Options:
   * disconnect - if you want to clear cart token.
   */
  async clear ({ commit, dispatch }, { disconnect = true } = {}) {
    commit(types.CART_RESET_TOTALS_SYNC)
    await commit(types.CART_LOAD_CART, [])

    if (disconnect) {
      commit(types.CART_SET_PENDING_COUPON, null)
      await dispatch('disconnect')
      await dispatch('loadServerCart');
    }
  },
  async disconnect ({ commit }) {
    commit(types.CART_LOAD_CART_SERVER_TOKEN, null);
  },
  async mergeGuestAndCustomer ({ dispatch }): Promise<void> {
    return dispatch('trackConnection', () => dispatch('performGuestCustomerMerge'))
  },
  async performGuestCustomerMerge ({ dispatch, getters }): Promise<void> {
    const cartToken = getters.getCartToken;
    const isCartEmpty = !getters.getCartItems.length;
    const shouldMergeCart = cartToken && !isCartEmpty;

    if (!shouldMergeCart) {
      return dispatch('loadServerCart');
    }

    const { result, resultCode } = await CartService.mergeGuestAndCustomer();

    if (resultCode === 200) {
      Logger.info('Customer and guest carts are merged.', 'cart', result)();
      await dispatch('switchCart', result);
    }
  },
  /** Selects a server cart and loads it. Resolves to `false` when it could not be loaded. */
  async switchCart ({ commit, dispatch, getters }, cartToken: string): Promise<boolean> {
    const previousToken = getters.getCartToken
    const previousItems = getters.getCartItems
    commit(types.CART_LOAD_CART_SERVER_TOKEN, cartToken)
    const isLoaded = await dispatch('pullServerCart')

    const isOtherCart = previousToken !== cartToken && getters.getCartToken === cartToken

    // The lines are still those of the previous cart, unless another pull has loaded the new ones meanwhile
    if (!isLoaded && isOtherCart && getters.getCartItems === previousItems) {
      commit(types.CART_SET_ITEMS, { items: [] })
    }

    return isLoaded
  },
  async connect ({ dispatch }) {
    return dispatch('trackConnection', async () => {
      const task = await dispatch('createCartToken')

      if (task?.resultCode === 200) {
        await dispatch('pullServerCart')
      }
    })
  },
  /** Requests a server cart and selects it. It does not read the cart. */
  async createCartToken (
    { getters, rootGetters, dispatch, commit },
    { guestCart = false }: { guestCart?: boolean } = {}
  ): Promise<Task> {
    const userToken = rootGetters['user/getToken'];
    const task: Task = await CartService.getCartToken(guestCart);
    const { result, resultCode } = task

    if (resultCode === 200) {
      Logger.info('Server cart token created.', 'cart', result)();
      commit(types.CART_LOAD_CART_SERVER_TOKEN, result);
      EventBus.$emit('cart-connected', { cartId: result, userToken });

      return task
    }

    if (resultCode === 401 && getters.bypassCounter < config.queues.maxCartBypassAttempts) {
      Logger.log('Bypassing with guest cart' + getters.bypassCounter, 'cart')()
      commit(types.CART_UPDATE_BYPASS_COUNTER, { counter: 1 })
      Logger.error(result, 'cart')()

      return dispatch('createCartToken', { guestCart: true })
    }

    Logger.warn('The cart could not be created', 'cart')()

    return task
  },
  /**
   * Create cart token when there are products in cart and we don't have token already
   */
  async create (
    { dispatch, getters },
    { ignoreClientItemsCount } = { ignoreClientItemsCount: false }
  ): Promise<Task | undefined> {
    const storedItems = getters['getCartItems'] || []
    const cartToken = getters['getCartToken']

    if ((storedItems.length || ignoreClientItemsCount) && !cartToken) {
      Logger.info('Creating server cart token', 'cart')()
      return dispatch('createCartToken', { guestCart: false })
    }

    EventBus.$emit('cart-created', cartToken)
  }
}

export default connectActions
