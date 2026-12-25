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
  async clear ({ commit, dispatch, state }, { disconnect = true } = {}) {
    commit(types.CART_RESET_TOTALS_SYNC)
    await commit(types.CART_LOAD_CART, [])

    if (disconnect) {
      commit(types.CART_SET_PENDING_COUPON, null)
      await dispatch('disconnect')

      if (state.syncPromise) {
        // The reconnect reads the cart, which queues behind the running operation. When this action is called
        // from within that operation (for example by a change that finds the cart missing), awaiting it would
        // wait for itself forever, so it starts after the operation finished.
        dispatch('trackConnection', async () => {
          await dispatch('waitForCartSync')
          await dispatch('synchronizeCart')
        })
          .catch((error) => Logger.error(error, 'cart')())

        return
      }

      await dispatch('synchronizeCart');
    }
  },
  async disconnect ({ commit }) {
    commit(types.BUMP_CART_GENERATION)
    commit(types.CART_LOAD_CART_SERVER_TOKEN, null);
  },
  async mergeGuestAndCustomer ({ dispatch }): Promise<void> {
    return dispatch('trackConnection', () => dispatch('performGuestCustomerMerge'))
  },
  async performGuestCustomerMerge ({ commit, dispatch, getters, state }): Promise<void> {
    const cartToken = getters.getCartToken;
    const isCartEmpty = !getters.getCartItems.length;
    const shouldMergeCart = cartToken && !isCartEmpty;

    if (!shouldMergeCart) {
      return dispatch('synchronizeCart');
    }

    // A logout or another cart, also from another tab, makes the merge of this cart obsolete
    const generation = state.cartGeneration
    const isObsolete = () => state.cartGeneration !== generation

    const read = await dispatch('runInQueue', async () => {
      if (isObsolete()) return

      const { result, resultCode } = await CartService.mergeGuestAndCustomer();

      if (resultCode !== 200 || isObsolete()) return

      Logger.info('Customer and guest carts are merged.', 'cart', result)();
      commit(types.CART_LOAD_CART_SERVER_TOKEN, result);

      return dispatch('readCartAndApplyCoupon');
    });

    await read?.refresh
  },
  async connect ({ dispatch }) {
    return dispatch('trackConnection', async () => {
      const read = await dispatch('runInQueue', async () => {
        const task = await dispatch('createCartToken')

        if (task?.resultCode !== 200) return

        return dispatch('readCartAndApplyCoupon')
      })

      await read?.refresh
    })
  },
  /**
   * Requests a server cart and selects it. It does not read the cart. Resolves to nothing when the connection
   * ended or another tab selected a cart while the request ran.
   */
  async createCartToken (
    { getters, rootGetters, dispatch, commit, state },
    { guestCart = false }: { guestCart?: boolean } = {}
  ): Promise<Task | undefined> {
    return dispatch('trackConnection', async () => {
      const userToken = rootGetters['user/getToken'];
      const generation = state.cartGeneration
      const cartToken = getters.getCartToken
      const task: Task = await CartService.getCartToken(guestCart);
      const { result, resultCode } = task

      if (state.cartGeneration !== generation || getters.getCartToken !== cartToken) {
        Logger.info('Ignoring the cart token of an obsolete request.', 'cart')()

        return
      }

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
    })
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
