import { createListenerHook, createMutatorHook } from '@vue-storefront/core/lib/hooks'
import CartItem from '../types/CartItem';
import SavedCartItem from '../types/SavedCartItem';

export interface AfterAddToCartPayload {
  cartItem: CartItem,
  // The item that the server saved
  savedItem: SavedCartItem
}

const {
  hook: beforeAddToCartHook,
  executor: beforeAddToCartExecutor
} = createMutatorHook<{ cartItem: CartItem }, any>()

const {
  hook: afterAddToCartHook,
  executor: afterAddToCartExecutor
} = createListenerHook<AfterAddToCartPayload>()

const {
  hook: beforeRemoveFromCartHook,
  executor: beforeRemoveFromCartExecutor
} = createMutatorHook<{ cartItem: CartItem }, any>()

const {
  hook: afterRemoveFromCartHook,
  executor: afterRemoveFromCartExecutor
} = createListenerHook<any>()

const {
  hook: afterLoadHook,
  executor: afterLoadExecutor
} = createListenerHook<any>()

const cartHooksExecutors = {
  beforeAddToCart: beforeAddToCartExecutor,
  afterAddToCart: afterAddToCartExecutor,
  beforeRemoveFromCart: beforeRemoveFromCartExecutor,
  afterRemoveFromCart: afterRemoveFromCartExecutor,
  afterLoad: afterLoadExecutor
}

const cartHooks = {
  beforeAddToCart: beforeAddToCartHook,
  afterAddToCart: afterAddToCartHook,
  beforeRemoveFromCart: beforeRemoveFromCartHook,
  afterRemoveFromCart: afterRemoveFromCartHook,
  afterLoad: afterLoadHook
}

export {
  cartHooks,
  cartHooksExecutors
}
