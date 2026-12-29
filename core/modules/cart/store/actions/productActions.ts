import { SearchQuery } from 'storefront-query-builder'
import { Logger } from '@vue-storefront/core/lib/logger'

const productActions = {
  async findProductOption ({ dispatch }, { serverItem }) {
    if (serverItem.product_type === 'configurable') {
      let query = new SearchQuery()
      query = query.applyFilter({ key: 'configurable_children.sku', value: { 'eq': serverItem.sku } })

      const { items } = await dispatch('product/findProducts', {
        query,
        start: 0,
        size: 1,
        options: {
          prefetchGroupProducts: false,
          separateSelectedVariant: true
        }
      }, { root: true })

      return items.length >= 1 ? { sku: items[0].sku, childSku: serverItem.sku } : null
    }

    return { sku: serverItem.sku }
  },
  async getProductVariant ({ dispatch }, { serverItem }) {
    let singleProduct

    try {
      const options = await dispatch('findProductOption', { serverItem })
      singleProduct = options && await dispatch('product/single', { options }, { root: true })
    } catch (error) {
      Logger.error(error, 'cart')()
    }

    // Without product details, the item is shown with the data from Magento. A later merge can add the details.
    return {
      sku: serverItem.sku,
      name: serverItem.name,
      type_id: serverItem.product_type,
      ...singleProduct,
      server_item_id: serverItem.item_id,
      qty: serverItem.qty,
      server_cart_id: serverItem.quote_id,
      product_option: serverItem.product_option || singleProduct?.product_option
    }
  }
}

export default productActions
