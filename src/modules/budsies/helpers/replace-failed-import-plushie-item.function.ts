import FailedImportItemMerge from '@vue-storefront/core/modules/cart/types/FailedImportItemMerge';

/**
 * An item for a specific plushie, such as an extra charge, replaces the previous one.
 * Items of one plushie match even when they are different products, so those are left to the usual merge.
 */
export default function replaceFailedImportPlushieItem (merge: FailedImportItemMerge): FailedImportItemMerge {
  const { clientItem, serverItem } = merge;

  if (!clientItem.extension_attributes?.plushie_id) {
    return merge;
  }

  return { ...merge, mode: clientItem.sku === serverItem.sku ? 'replace' : 'none' };
}
