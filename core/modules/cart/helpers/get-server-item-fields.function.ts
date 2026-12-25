import cloneDeep from 'lodash-es/cloneDeep'

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { getProductOptions } from 'src/modules/shared'

import productChecksum from './productChecksum'

/** The fields of a cart line that the server decides, for both a saved item and a read one */
export function getServerItemFields (serverItem: any): Record<string, any> {
  const fields: Record<string, any> = {
    server_item_id: serverItem.item_id,
    server_cart_id: serverItem.quote_id,
    product_option: getProductOptions(serverItem),
    qty: serverItem.qty,
    ...(serverItem.product_type ? { type_id: serverItem.product_type } : {})
  }

  EventBus.$emit('cart-prepare-item-product', { product: fields, serverItem })

  return { ...fields, checksum: productChecksum(cloneDeep(fields) as any) }
}
