import { SearchQuery } from 'storefront-query-builder';
import { ConstructorConfig } from './constructor-config';

export const giftCardSku = 'am_gift_card';

/** Unique SKUs to load: the gift card and the catalog inputs of every product the storefront offers. */
export function constructorSkus (config: ConstructorConfig): string[] {
  return [...new Set([
    giftCardSku,
    ...(config.kitSku ? [config.kitSku] : []),
    ...config.products.flatMap(product =>
      [product.bundleSku, product.variantSku, ...product.upgradeSkus, ...(product.memorialSkus || [])]
    )
  ])];
}

export async function loadConstructorProducts (store: any, config: ConstructorConfig): Promise<void> {
  const skus = constructorSkus(config);
  const query = new SearchQuery().applyFilter({ key: 'sku', value: { in: skus } });
  await store.dispatch('product/findProducts', { query, size: skus.length, options: { prefetchGroupProducts: false } });
}
