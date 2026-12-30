import type { ActionContext } from 'vuex'
import i18n from '@vue-storefront/i18n'
import RootState from '@vue-storefront/core/types/RootState'
import { Logger } from '@vue-storefront/core/lib/logger'
import Task from '@vue-storefront/core/lib/sync/types/Task'
import ServerError from 'src/modules/shared/types/server-error'

import CartState from '../../types/CartState'
import LostResponseError from '../../types/LostResponseError'
import MissingLineError from '../../types/MissingLineError'
import SavedCartItem from '../../types/SavedCartItem'
import * as types from '../mutation-types'
import { isCartNotFoundError } from '../../helpers/is-cart-not-found-error'

export async function holdCartUpdate<T> (
  { commit }: Pick<ActionContext<CartState, RootState>, 'commit'>,
  operation: () => Promise<T>
): Promise<T> {
  commit(types.START_CART_UPDATE)

  try {
    return await operation()
  } finally {
    commit(types.FINISH_CART_UPDATE)
  }
}

/** Returns `undefined` for a failed request and `null` for a response belonging to a replaced cart. */
export async function runCartRequest (
  { getters }: Pick<ActionContext<CartState, RootState>, 'getters'>,
  request: () => Promise<Task>
): Promise<Task | null | undefined> {
  const cartId = getters.getCartToken
  let task: Task | undefined

  try {
    task = await request()
  } catch (error) {
    Logger.error(error, 'cart')()
  }

  return getters.getCartToken === cartId ? task : null
}

/** Throws a shopper-facing error if the change cannot be confirmed. */
export async function sendCartChange<Result = SavedCartItem> (
  context: Pick<ActionContext<CartState, RootState>, 'dispatch' | 'getters'>,
  request: () => Promise<Task>,
  itemId?: number | string
): Promise<Result> {
  const cartId = context.getters.getCartToken
  const createUnavailableError = () =>
    new ServerError(i18n.t('Your cart is no longer available. Please add your items again.').toString())
  const pullChangedCart = async () => {
    await context.dispatch('pullServerCart')

    // The lines of another cart, for example after a logout, tell nothing about this change
    if (context.getters.getCartToken !== cartId) throw createUnavailableError()
  }
  const task = await runCartRequest(context, request)

  if (task?.resultCode === 200) return task.result

  if (task === null || (task && isCartNotFoundError(task))) {
    if (task) await context.dispatch('clear')

    throw createUnavailableError()
  }

  if (typeof task?.result === 'string' && task.result.trim()) {
    // The server does not have the line, so the local list is old
    if (itemId && task.resultCode === 404) {
      await pullChangedCart()

      if (!context.getters.getCartItems.some((item) => String(item.server_item_id) === String(itemId))) {
        throw new MissingLineError(i18n.t('Your cart has changed. Please check it and try again.').toString())
      }
    }

    throw new ServerError(task.result)
  }

  await pullChangedCart()

  throw new LostResponseError(i18n.t('Something went wrong. Please try again.').toString())
}
