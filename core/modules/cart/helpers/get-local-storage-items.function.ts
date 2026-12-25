import rootStore from '@vue-storefront/core/store'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { parseLocalStorageValue } from 'src/modules/shared';

import { checkMultiStoreLocalStorageKey } from 'src/modules/shared/helpers/check-multi-store-local-storage-key.function';

import {
  CART_LOAD_CART_SERVER_TOKEN,
  CART_SET_ITEMS,
  CART_SET_PENDING_COUPON,
  CART_UPD_TOTALS,
  SET_DISPLAY_TOTALS
} from '../store/mutation-types';
import { doTotalsMatchCart } from './do-totals-match-cart.function';
import { isSameCartContents } from './is-same-cart-contents.function';

// The cart ID goes first: everything else belongs to it
const storedCartPaths = [
  'cart/current-cart-token',
  'cart/current-cart',
  'cart/current-totals',
  'cart/pending-coupon-code'
]

export function getStoredCartKeys (): string[] {
  const keys = Object.keys(localStorage)

  return storedCartPaths.reduce<string[]>(
    (result, path) => result.concat(keys.filter((key) => checkMultiStoreLocalStorageKey(key, path))),
    []
  )
}

const isEqualData = (data: unknown, otherData: unknown): boolean => JSON.stringify(data) === JSON.stringify(otherData)

// An empty cart cannot be paid: its amounts go, running refreshes must not restore them, checkout leaves
function onSharedCartEmptied (): void {
  rootStore.dispatch('cart/clearTotals')
  EventBus.$emit('cart-after-delete', { items: [] })
}

function applyStoredItems (items: any[]): void {
  const currentItems = (rootStore.state as any).cart.cartItems

  if (isEqualData(items, currentItems)) return

  const isChanged = !isSameCartContents(items, currentItems)
  rootStore.commit(`cart/${CART_SET_ITEMS}`, { items })

  if (!isChanged) return

  if (!items.length) {
    onSharedCartEmptied()
  }

  rootStore.dispatch('cart/restartRunningWork')
  rootStore.dispatch('cart/scheduleSharedCartCheck')
}

// A tab that has its own successful refresh of the cart pays with the received totals. Others only show them.
function applyStoredTotals (totals: any): void {
  const state = (rootStore.state as any).cart

  if (!doTotalsMatchCart(totals, state.cartServerToken, state.cartItems)) return

  if (!state.cartServerLastTotalsSyncDate) {
    if (isEqualData(totals, state.displayTotals)) return

    rootStore.commit(`cart/${SET_DISPLAY_TOTALS}`, totals)
  } else {
    if (isEqualData(totals.platformTotals, state.platformTotals)) return

    rootStore.commit(`cart/${CART_UPD_TOTALS}`, totals)
  }

  rootStore.dispatch('cart/restartRunningWork')
}

export function getItemsFromStorage ({ key }) {
  const path = storedCartPaths.find((storedPath) => checkMultiStoreLocalStorageKey(key, storedPath))

  if (!path) return

  const value = parseLocalStorageValue(localStorage[key]);

  if (path === 'cart/current-cart-token') {
    rootStore.commit(`cart/${CART_LOAD_CART_SERVER_TOKEN}`, value || null);
  } else if (path === 'cart/current-cart') {
    applyStoredItems(value || [])
  } else if (path === 'cart/current-totals') {
    applyStoredTotals(value)
  } else {
    rootStore.commit(`cart/${CART_SET_PENDING_COUPON}`, value);
  }
}
