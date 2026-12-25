import { SearchQuery } from 'storefront-query-builder'

import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import { CartService } from '@vue-storefront/core/data-resolver'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import Task from '@vue-storefront/core/lib/sync/types/Task'

import CartItem from '../../types/CartItem'
import prepareProductsToAdd from '../../helpers/prepareProductsToAdd'
import { findCartLine } from '../../helpers/cart-line.function'
import { getServerItemFields } from '../../helpers/get-server-item-fields.function'
import { isCartNotFoundError } from '../../helpers/is-cart-not-found-error'
import { isSameCartContents } from '../../helpers/is-same-cart-contents.function'
import { updateClientItemProductData } from '../../helpers/update-client-item-product-data.function'

export interface CartRead {
  status: 'ok' | 'failed' | 'missing' | 'skipped',
  // The totals refresh that the read started
  refresh?: Promise<unknown>
}

const readActions = {
  /** Reads the cart and replaces the local one with it. It runs inside a queued operation. */
  async readCart (
    { commit, dispatch, getters, state },
    { isConfirmation = false }: { isConfirmation?: boolean } = {}
  ): Promise<CartRead> {
    const cartToken = getters.getCartToken

    if (!cartToken || !getters.canUpdateMethods) {
      return { status: 'skipped' }
    }

    const generation = state.cartGeneration
    const isReplaced = () => state.cartGeneration !== generation
    const isFullRead = !isConfirmation || state.isCartReadDue
    let task: Task | undefined

    // A request for a read that comes while this one runs makes its answer outdated
    commit(types.SET_CART_READ_DUE, false)

    try {
      task = await CartService.getItems()
    } catch (error) {
      Logger.error(error, 'cart')()
    }

    if (isReplaced() || state.isCartReadDue) return { status: 'skipped' }

    if (task && isCartNotFoundError(task)) {
      await dispatch('clear', { disconnect: true })

      return { status: 'missing' }
    }

    if (task?.resultCode !== 200 || !Array.isArray(task.result)) {
      commit(types.SET_CART_READ_DUE, true)

      return { status: 'failed' }
    }

    const serverItems = task.result
      .filter(Boolean)
      .map((item) => item.product_type === 'bundle' ? { ...item, sku: item.sku.split('-')[0] } : item)

    // Another tab already applied the change that this read confirms, and it also refreshes the totals
    if (
      !isFullRead &&
      !state.isTotalsSyncRequired &&
      isSameCartContents(getters.getCartItems, serverItems.map((item) => getServerItemFields(item) as CartItem))
    ) {
      return { status: 'ok' }
    }

    let releaseTotals: (areLinesReady: boolean) => void = () => undefined
    const linesReady = new Promise<boolean>((resolve) => { releaseTotals = resolve })
    let refresh: Promise<unknown> | undefined

    if (serverItems.length) {
      commit(types.SET_TOTALS_SYNC_REQUIRED)

      refresh = dispatch('syncTotals', {
        forceServerSync: true,
        hasServerItems: true,
        beforeApply: linesReady
      }).catch((error) => Logger.error(error, 'cart')())
    }

    const lines: CartItem[] = await dispatch('buildCartLines', serverItems)

    if (isReplaced() || state.isCartReadDue) {
      releaseTotals(false)

      return { status: 'skipped' }
    }

    const previousLines: CartItem[] = getters.getCartItems
    const addedItems = lines.filter((line) => !findCartLine(previousLines, line))

    commit(types.CART_SET_ITEMS, { items: lines, addedItems })

    releaseTotals(true)

    if (!serverItems.length) {
      await dispatch('clearTotals')
      EventBus.$emit('cart-after-delete', { items: lines })
    } else {
      lines.forEach((item) => EventBus.$emit('cart-after-itemchanged', { item }))
    }

    return { status: 'ok', refresh }
  },
  /**
   * The server does not return product data, so the lines take it from the catalog. A failed catalog request
   * keeps the known lines and leaves out only the ones without product data.
   */
  async buildCartLines ({ dispatch, getters, rootGetters }, serverItems: any[]): Promise<CartItem[]> {
    if (!serverItems.length) return []

    let catalogProducts: any[] | undefined

    try {
      const query = new SearchQuery().applyFilter({
        key: 'sku',
        value: { 'in': Array.from(new Set(serverItems.map((item) => item.sku))) }
      })
      const response = await dispatch('product/findProducts', { query, size: serverItems.length }, { root: true })
      catalogProducts = response.items
    } catch (error) {
      Logger.error(error, 'cart')()
    }

    const lines: CartItem[] = []

    for (const serverItem of serverItems) {
      const fields = getServerItemFields(serverItem)
      // Reads the store after the lookup, so data that a line got meanwhile is kept
      const currentLine = findCartLine(getters.getCartItems, fields as CartItem)
      let line: any = currentLine
      const isInCatalog = catalogProducts?.some((product) => product.sku === (currentLine?.sku ?? serverItem.sku))

      if (catalogProducts && (!currentLine || !isInCatalog)) {
        // Also resolves a configurable child, which the lookup by SKU does not return
        const variant = await dispatch('getProductVariant', { serverItem })

        if (!variant) continue

        EventBus.$emit('cart-prepare-item-product', { product: variant, serverItem })
        line = currentLine || prepareProductsToAdd(variant)[0]
      }

      if (!line) continue

      line = {
        ...line,
        ...fields,
        extension_attributes: fields.extension_attributes || line.extension_attributes
      }

      const product = catalogProducts && rootGetters['product/getProductBySkuDictionary'][line.sku]
      lines.push(product ? updateClientItemProductData(line, product) : line)
    }

    return lines
  },
  /** Reads the cart and applies a pending coupon, which needs the refreshed cart */
  async readCartAndApplyCoupon ({ dispatch }, options = {}): Promise<CartRead> {
    const read: CartRead = await dispatch('readCart', options)

    await dispatch('applyPendingCouponAfterRefresh', read.refresh)

    return read
  },
  async applyPendingCouponAfterRefresh ({ dispatch, getters }, refresh?: Promise<unknown>) {
    if (!refresh || !getters.getPendingCouponCode || getters.getCoupon) return

    await refresh

    // The refresh failed: it is not known if the cart already has a coupon
    if (getters.isTotalsSyncRequired) return

    await dispatch('applyPendingCouponInCartTransaction')
  },
  /** Queues one cart read. The caller can wait for it, but must not do so from within a queued operation. */
  requestCartRead (
    { commit, dispatch, state },
    { isConfirmation = false }: { isConfirmation?: boolean } = {}
  ): Promise<unknown> {
    if (!isConfirmation) commit(types.SET_CART_READ_DUE, true)

    return dispatch('runInQueue', async () => {
      // An earlier read in the queue can have served this request
      if (isConfirmation || state.isCartReadDue) {
        await dispatch('readCartAndApplyCoupon', { isConfirmation })
      }
    }).catch((error) => Logger.error(error, 'cart')())
  },
  /** Explicit cart restoration: login, reorder and cart recovery. It waits for the totals. */
  async pullServerCart ({ dispatch }): Promise<void> {
    const read: CartRead = await dispatch('runInQueue', () => dispatch('readCartAndApplyCoupon'))

    await read.refresh
  },
  /** Corrects the cart once when the refreshed totals have other items than the cart */
  async checkTotalsItems ({ commit, dispatch, getters, state }) {
    await dispatch('waitForCartSync')

    if (Object.keys(state.pendingQuantities).length || !getters.getLastTotalsSyncDate || getters.isTotalsSyncRequired) {
      return
    }

    const cartIds = getters.getCartItems.map((item) => String(item.server_item_id)).sort().join()
    const totalsIds = Object.keys(state.itemsAfterPlatformTotals).sort().join()

    if (cartIds === totalsIds) return

    if (state.isTotalsItemsCorrected) {
      Logger.error(`The totals have other items than the cart: ${totalsIds} and ${cartIds}`, 'cart')()

      return
    }

    commit(types.SET_TOTALS_ITEMS_CORRECTED, true)
    await dispatch('requestCartRead')
  }
}

export default readActions
