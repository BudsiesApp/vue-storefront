import cloneDeep from 'lodash-es/cloneDeep'

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { getProductOptions } from 'src/modules/shared'

import CartItem from '../types/CartItem'
import SavedCartItem from '../types/SavedCartItem'
import productChecksum from './productChecksum'

/** A cart line is the product data with the fields that the server decides */
export function toCartLine (product: CartItem, serverItem: SavedCartItem): CartItem {
  const fields: Record<string, any> = {
    server_item_id: serverItem.item_id,
    server_cart_id: serverItem.quote_id,
    product_option: getProductOptions(serverItem),
    qty: serverItem.qty,
    ...(serverItem.product_type ? { type_id: serverItem.product_type } : {})
  }

  EventBus.$emit('cart-prepare-item-product', { product: fields, serverItem })

  return { ...product, ...fields, checksum: productChecksum(cloneDeep(fields) as any) }
}
