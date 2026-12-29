import { ProductOptions } from '@vue-storefront/core/modules/catalog/types/Product'
import { ExtensionAttributes } from 'src/modules/customization-system'

/** A cart line as the server returns it */
export default interface SavedCartItem {
  item_id: number | string,
  quote_id: string,
  sku: string,
  name?: string,
  qty: number,
  product_type?: string,
  product_option?: ProductOptions,
  extension_attributes?: ExtensionAttributes
}
