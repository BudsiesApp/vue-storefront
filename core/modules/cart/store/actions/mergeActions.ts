import * as types from '@vue-storefront/core/modules/cart/store/mutation-types'
import { Logger } from '@vue-storefront/core/lib/logger'
import config from 'config'
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { CartService } from '@vue-storefront/core/data-resolver'
import {
  productsEquals,
  createDiffLog,
  notifications,
  createCartItemForUpdate
} from '@vue-storefront/core/modules/cart/helpers'
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import productChecksum from '@vue-storefront/core/modules/cart/helpers/productChecksum';
import { SearchQuery } from 'storefront-query-builder'
import { getProductOptions } from 'src/modules/shared'

import { cartHooksExecutors } from './../../hooks'
import ServerItem from '../../types/Servertem'
import { DiffLog } from '../../helpers/createDiffLog'
import { isClientItemHasRequiredServerItemFields } from '../../helpers/is-client-item-has-required-server-item-fields.function'
import { findCartItem } from '../../helpers/find-cart-item.function'
import { getClientItemProductData } from '../../helpers/update-client-item-product-data.function';

async function loadClientItemsProducts (clientItems: CartItem[], dispatch) {
  const itemsSkuSet = new Set<string>();

  for (const item of clientItems) {
    itemsSkuSet.add(item.sku)
  }

  if (!itemsSkuSet.size) {
    return;
  }

  const productSearchQuery = new SearchQuery()
    .applyFilter(
      {
        key: 'sku',
        value: {
          'in': Array.from(itemsSkuSet)
        }
      }
    );

  await dispatch(
    'product/findProducts',
    {
      query: productSearchQuery,
      size: clientItems.length
    },
    {
      root: true
    }
  )
}

// An item that cannot be compared is reported by the merge of that item and must not stop the others
function isSameProduct (serverItem, clientItem: CartItem): boolean {
  try {
    return productsEquals(serverItem, clientItem)
  } catch (e) {
    Logger.debug('Problem matching item', 'cart', clientItem)()
    return false
  }
}

const mergeActions = {
  async updateClientItem ({ dispatch }, { clientItem, serverItem }) {
    const cartItem = clientItem === null ? await dispatch('getItem', serverItem) : clientItem

    if (!cartItem || typeof serverItem.item_id === 'undefined') return

    const product: ServerItem = {
      server_item_id: serverItem.item_id,
      sku: cartItem.sku,
      server_cart_id: serverItem.quote_id,
      product_option: getProductOptions(serverItem),
      type_id: serverItem.product_type
    }

    EventBus.$emit('cart-prepare-item-product', { product, serverItem });

    const productWithChecksum = { ...product, checksum: productChecksum(product) };

    await dispatch('updateItem', { product: productWithChecksum })
    EventBus.$emit('cart-after-itemchanged', { item: cartItem })
  },
  async updateClientItemProductData ({ dispatch, rootGetters }, clientItem) {
    const product = rootGetters['product/getProductBySkuDictionary'][clientItem.sku];

    if (!product) {
      return;
    }

    // The cart item can have changed since it was read, so only the product fields are written
    await dispatch('updateItem', { cartItem: clientItem, product: getClientItemProductData(product) })
  },
  async processUpdateServerItemResponse (
    { commit, dispatch, getters, rootGetters },
    {
      clientItem,
      sentModificationNumber,
      serverItem,
      diffLog,
      resultCode,
      result
    }: {
      clientItem: CartItem,
      sentModificationNumber: number | undefined,
      serverItem: Pick<CartItem, 'qty'> | undefined,
      diffLog: DiffLog,
      resultCode: number,
      result: any
    }
  ) {
    const wasUpdatedSuccessfully = resultCode === 200

    diffLog.pushServerResponse({
      status: resultCode,
      sku: clientItem.sku,
      result: result
    })

    if (resultCode === 404) {
      return diffLog;
    }

    if (!wasUpdatedSuccessfully && !serverItem) {
      commit(types.CART_DEL_ITEM, { product: clientItem, removeByParentSku: false })
      return diffLog
    }

    if (!wasUpdatedSuccessfully && (clientItem.server_item_id || clientItem.item_id)) {
      // Go back to the quantity and choices Magento last accepted, also when the item changed again in the meantime
      commit(types.CART_CLEAR_ITEM_MODIFIED, { product: clientItem })
      await dispatch('updateItem', { cartItem: clientItem, product: { qty: serverItem.qty } })
      await dispatch('updateClientItem', { clientItem, serverItem })
      return diffLog
    }

    if (!wasUpdatedSuccessfully) {
      Logger.warn('Removing product from cart', 'cart', clientItem)()
      commit(types.CART_DEL_NON_CONFIRMED_ITEM, { product: clientItem })
      return diffLog
    }

    if (!rootGetters['checkout/isUserInCheckout']) {
      const isThisNewItemAddedToTheCart = (!clientItem || !clientItem.server_item_id)
      diffLog.pushNotification(
        isThisNewItemAddedToTheCart ? notifications.productAddedToCart() : notifications.productQuantityUpdated()
      )
    }

    const currentItem = findCartItem(getters.getCartItems, clientItem)

    if (currentItem?.modificationNumber !== sentModificationNumber) {
      // The next synchronization sends the newer change. With the server item ID it updates a new item, not adds it again.
      await dispatch('updateItem', {
        cartItem: clientItem,
        product: { server_item_id: result.item_id, server_cart_id: result.quote_id }
      })

      return diffLog;
    }

    commit(types.CART_CLEAR_ITEM_MODIFIED, { product: clientItem })
    await dispatch('updateClientItem', { clientItem, serverItem: result })

    return diffLog;
  },
  async updateServerItem ({ getters, dispatch }, { clientItem, serverItem, updateIds, mergeQty }) {
    let diffLog = createDiffLog()
    const sentModificationNumber = clientItem.modificationNumber
    const cartItem = createCartItemForUpdate(clientItem, serverItem, updateIds, mergeQty)

    try {
      const updateItemTask = await CartService.updateItem(getters.getCartToken, cartItem)

      Logger.debug('Cart item server sync' + updateItemTask, 'cart')()

      diffLog = await dispatch(
        'processUpdateServerItemResponse',
        {
          clientItem,
          sentModificationNumber,
          serverItem,
          diffLog,
          resultCode: updateItemTask.resultCode,
          result: updateItemTask.result
        }
      )
    } catch (error) {
      diffLog = await dispatch(
        'processUpdateServerItemResponse',
        {
          clientItem,
          sentModificationNumber,
          serverItem,
          diffLog,
          resultCode: 500,
          result: undefined
        }
      )
    }

    return diffLog
  },
  async synchronizeServerItem ({ commit, dispatch }, { serverItem, clientItem, isSelected, forceClientState, dryRun, mergeQty }) {
    const diffLog = createDiffLog()

    if (!serverItem) {
      Logger.warn('No server item with sku ' + clientItem.sku + ' on stock.', 'cart')()
      diffLog.pushServerParty({ sku: clientItem.sku, status: 'no-item' })

      if (dryRun) return diffLog
      if (clientItem.isModified && !isSelected) return diffLog
      if (isSelected && (forceClientState || !config.cart.serverSyncCanRemoveLocalItems)) {
        const updateServerItemDiffLog = await dispatch('updateServerItem', { clientItem, serverItem, updateIds: false })
        return diffLog.merge(updateServerItemDiffLog)
      }

      commit(types.CART_DEL_ITEM, { product: clientItem, removeByParentSku: false });
      return diffLog
    }

    const isWrongQty = serverItem.qty !== clientItem.qty || mergeQty

    if (isWrongQty) {
      Logger.log('Wrong qty for ' + clientItem.sku, clientItem.qty, serverItem.qty)()
      diffLog.pushServerParty({ sku: clientItem.sku, status: 'wrong-qty', 'client-qty': clientItem.qty, 'server-qty': serverItem.qty })
    }

    if (dryRun) return diffLog

    if (clientItem.isModified) {
      if (!isSelected) return diffLog

      const updateServerItemDiffLog = await dispatch('updateServerItem', { clientItem, serverItem, updateIds: true, mergeQty })

      return diffLog.merge(updateServerItemDiffLog)
    }

    if (isWrongQty) {
      await dispatch('updateItem', { cartItem: clientItem, product: { qty: serverItem.qty } })
    }

    return diffLog
  },
  async mergeClientItem ({ dispatch }, { clientItem, isSelected, serverItems, forceClientState, dryRun, mergeQty }) {
    const serverItem = serverItems.find(itm => productsEquals(itm, clientItem))
    const diffLog = await dispatch('synchronizeServerItem', { serverItem, clientItem, isSelected, forceClientState, dryRun, mergeQty })

    if (!diffLog.isEmpty()) return diffLog

    Logger.info('Server and client item with SKU ' + clientItem.sku + ' synced. Updating cart.', 'cart', 'cart')()
    if (!dryRun) {
      const product = {
        sku: clientItem.sku,
        server_cart_id: serverItem.quote_id,
        server_item_id: serverItem.item_id,
        product_option: getProductOptions(serverItem),
        type_id: serverItem.product_type
      }

      await dispatch('updateItem', { product })
    }

    return diffLog
  },
  async mergeClientItems ({ dispatch, getters }, { clientItems, selectedItems, serverItems, forceClientState, dryRun, mergeQty }) {
    const diffLog = createDiffLog()

    for (const clientItem of clientItems) {
      try {
        const currentItem = findCartItem(getters.getCartItems, clientItem)
        if (!currentItem) continue

        const isSelected = selectedItems.has(clientItem)
        const mergeClientItemDiffLog = await dispatch('mergeClientItem', { clientItem: currentItem, isSelected, serverItems, forceClientState, dryRun, mergeQty })
        diffLog.merge(mergeClientItemDiffLog)

        if (diffLog.hasNotFoundServerResponse()) {
          return diffLog;
        }
      } catch (e) {
        Logger.debug('Problem syncing clientItem', 'cart', clientItem)()
      }
    }

    return diffLog
  },
  async mergeServerItem ({ dispatch, getters }, { clientItems, serverItem, forceClientState, dryRun }) {
    const diffLog = createDiffLog()
    let clientItem: CartItem | undefined = clientItems.find(itm => productsEquals(itm, serverItem))

    if (clientItem) {
      if (findCartItem(getters.getCartItems, clientItem)?.isModified) return diffLog

      if (!forceClientState) {
        await dispatch('updateClientItem', { clientItem, serverItem });
        return diffLog;
      }
    }

    if (
      clientItem &&
      isClientItemHasRequiredServerItemFields(clientItem)
    ) return diffLog

    if (
      clientItem &&
      !isClientItemHasRequiredServerItemFields(clientItem)
    ) {
      await dispatch('updateClientItem', { clientItem, serverItem });
      return diffLog;
    }

    Logger.info('No client item for' + serverItem.sku, 'cart')()
    diffLog.pushClientParty({ sku: serverItem.sku, status: 'no-item' })
    if (dryRun) return diffLog

    if (forceClientState) {
      Logger.info('Removing product from cart', 'cart', serverItem)()
      Logger.log('Removing item' + serverItem.sku + serverItem.item_id, 'cart')()
      const cartItem = {
        sku: serverItem.sku,
        item_id: serverItem.item_id,
        quoteId: serverItem.quote_id
      } as any as CartItem

      const resp = await CartService.deleteItem(getters.getCartToken, cartItem)
      return diffLog.pushServerResponse({ status: resp.resultCode, sku: serverItem.sku, result: resp })
    }

    const productToAdd = await dispatch('getProductVariant', { serverItem })
    EventBus.$emit('cart-prepare-item-product', { product: productToAdd, serverItem });

    await dispatch('addItem', { productToAdd, forceServerSilence: true, source: 'server-import' })

    return diffLog
  },
  async mergeServerItems ({ dispatch }, { serverItems, clientItems, forceClientState, dryRun }) {
    const diffLog = createDiffLog()
    const definedServerItems = serverItems.filter(serverItem => serverItem)

    for (const serverItem of definedServerItems) {
      try {
        const mergeServerItemDiffLog = await dispatch('mergeServerItem', { clientItems, serverItem, forceClientState, dryRun })
        diffLog.merge(mergeServerItemDiffLog)
      } catch (e) {
        Logger.debug('Problem syncing serverItem', 'cart', serverItem)()
      }
    }

    return diffLog
  },
  async updateTotalsAfterMerge ({ commit, dispatch, getters }, { dryRun, skipTotalsUpdate }) {
    if (dryRun) return

    const refreshTotals = !skipTotalsUpdate && getters.isTotalsSyncRequired && getters.getCartItems.length > 0
    // The items are already merged. Do not make checkout think there are still edits to send while totals refresh.
    commit(types.CART_SET_ITEMS_HASH, getters.getCurrentCartHash)
    if (refreshTotals) {
      await dispatch('syncTotals', { forceServerSync: true })
    }
  },
  async updateItemsProductData (
    { dispatch, rootGetters }
  ) {
    const clientItems = rootGetters['cart/getCartItems'];

    try {
      await loadClientItemsProducts(clientItems, dispatch);
    } catch (error) {
      Logger.error(error, 'cart')()
    }

    for (const clientItem of clientItems) {
      await dispatch('updateClientItemProductData', clientItem);
    }
  },
  async merge ({ commit, getters, dispatch }, { serverItems, clientItems, dryRun = false, forceClientState = false, mergeQty = false, waitForTotalsUpdate = true, skipTotalsUpdate = false }) {
    const hookResult = cartHooksExecutors.beforeSync({ clientItems, serverItems })

    const diffLog = createDiffLog()
    const mergeParameters = {
      clientItems: hookResult.clientItems,
      serverItems: hookResult.serverItems,
      forceClientState,
      dryRun,
      mergeQty
    }
    // The server cart was read before the changes are sent, so its copies of the modified items are outdated.
    const outdatedServerItems = new Set(mergeParameters.clientItems
      .filter(clientItem => clientItem.isModified)
      .map(clientItem => mergeParameters.serverItems.find(serverItem => isSameProduct(serverItem, clientItem))))
    // An item changed or added after this point is sent by the synchronization queued for that change.
    const selectedItems = new Set(mergeParameters.clientItems
      .filter(clientItem => clientItem.isModified || !(clientItem.server_item_id || clientItem.item_id)))
    const mergeClientItemsDiffLog = await dispatch('mergeClientItems', { ...mergeParameters, selectedItems })

    if (mergeClientItemsDiffLog.hasNotFoundServerResponse()) {
      await dispatch(
        'clear',
        {
          disconnect: true,
          sync: false
        }
      );

      return mergeClientItemsDiffLog;
    }

    const mergeServerItemsDiffLog = await dispatch('mergeServerItems', {
      ...mergeParameters,
      serverItems: mergeParameters.serverItems.filter(serverItem => !outdatedServerItems.has(serverItem))
    })

    const updatePromises = Promise.all([
      dispatch('updateTotalsAfterMerge', { dryRun, skipTotalsUpdate }),
      dispatch('updateItemsProductData')
    ]);

    if (waitForTotalsUpdate) {
      await updatePromises;
    } else {
      updatePromises.catch(error => Logger.error(error, 'cart')());
    }

    diffLog
      .merge(mergeClientItemsDiffLog)
      .merge(mergeServerItemsDiffLog)
      .pushClientParty({ status: getters.isCartHashChanged ? 'update-required' : 'no-changes' })
      .pushServerParty({ status: getters.isTotalsSyncRequired ? 'update-required' : 'no-changes' })

    EventBus.$emit('servercart-after-diff', { diffLog: diffLog, serverItems: hookResult.serverItems, clientItems: hookResult.clientItems, dryRun: dryRun })
    Logger.info('Client/Server cart synchronised ', 'cart', diffLog)()

    return diffLog
  }
}

export default mergeActions
