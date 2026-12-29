import { SearchQuery } from 'storefront-query-builder'
import { Logger } from '@vue-storefront/core/lib/logger'
import { ProductService } from '@vue-storefront/core/data-resolver/ProductService'
import omitSelectedVariantFields from '@vue-storefront/core/modules/catalog/helpers/variant/omitSelectedVariantFields'
import CartItem from '../../types/CartItem'
import Product from '@vue-storefront/core/modules/catalog/types/Product'

const productActions = {
  /**
   * A configured product has its parent's name and picture. The variant's are on its own catalog product, which is
   * read past the product store, because the store holds the configured parent under the same SKU.
   */
  async addVariantData ({ getters }, { product }: { product: CartItem }): Promise<CartItem> {
    let variant: Product | null | undefined

    try {
      variant = await ProductService.getProductByKey({ options: { sku: String(product.sku) }, key: 'sku' })
    } catch (error) {
      Logger.error(error, 'cart')()
    }

    // Without the variant's product, a line keeps the name and picture it has
    const source: Product | undefined = variant || getters.getCartItems.find(({ sku }) => sku === product.sku)

    if (!source) return product

    const { name, image, thumbnail } = source

    return { ...product, name, ...(image && image !== 'no_selection' ? { image, thumbnail } : {}) }
  },
  async findProductOption (_, { serverItem }) {
    if (serverItem.product_type === 'configurable') {
      let query = new SearchQuery()
      query = query.applyFilter({ key: 'configurable_children.sku', value: { 'eq': serverItem.sku } })

      // Past the product store: product pages would show this unconfigured parent
      const { items } = await ProductService.getProducts({
        query,
        start: 0,
        size: 1,
        options: {
          prefetchGroupProducts: false,
          separateSelectedVariant: true
        }
      })

      return items.length >= 1 ? { sku: items[0].sku, childSku: serverItem.sku } : null
    }

    return { sku: serverItem.sku }
  },
  /** Resolves to nothing when the lookup fails or does not find the product */
  async getProductVariant ({ dispatch }, { serverItem }) {
    try {
      const options = await dispatch('findProductOption', { serverItem })

      const product = options && await dispatch('product/single', { options }, { root: true })
      if (!product) return

      // The catalog selects a sibling when the child is not available for purchase
      const child = product.configurable_children?.find(({ sku }) => sku === serverItem.sku)

      return await dispatch('addVariantData', {
        // The display options were built for the sibling
        product: child && child.sku !== product.sku
          ? { ...product, options: undefined, ...omitSelectedVariantFields(child) }
          : product
      })
    } catch (error) {
      Logger.error(error, 'cart')()
    }
  }
}

export default productActions
