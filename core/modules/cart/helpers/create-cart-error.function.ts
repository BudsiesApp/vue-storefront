import i18n from '@vue-storefront/i18n'
import Task from '@vue-storefront/core/lib/sync/types/Task'
import ServerError from 'src/modules/shared/types/server-error'

import { isCartNotFoundError } from './is-cart-not-found-error'

export interface CartRequestFailure {
  error: ServerError,
  isCartMissing: boolean
}

/** The server gave no usable answer, so it can have saved the change */
export class UnansweredWriteError extends ServerError {
  public constructor () {
    super(i18n.t('Something went wrong. Please try again.').toString())
    Object.setPrototypeOf(this, UnansweredWriteError.prototype)
  }
}

export function createMissingCartError (): CartRequestFailure {
  return {
    error: new ServerError(i18n.t('Your cart is no longer available. Please add your items again.').toString()),
    isCartMissing: true
  }
}

/** Converts a failed response, or a request without a response, to the error that the shopper sees */
export function createCartError (task?: Task): CartRequestFailure {
  if (task && isCartNotFoundError(task)) {
    return createMissingCartError()
  }

  const message = typeof task?.result === 'string' ? task.result : ''

  return {
    error: message.trim() ? new ServerError(message) : new UnansweredWriteError(),
    isCartMissing: false
  }
}
