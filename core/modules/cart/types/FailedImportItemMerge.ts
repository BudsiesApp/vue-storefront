import CartItem from './CartItem';

/**
 * How an added item is merged with a matching Magento item that is missing from the cart after a failed import:
 * - `add`: its quantity is added to the Magento item
 * - `replace`: its quantity and options replace those of the Magento item
 * - `none`: the items are merged like any other matching items
 */
export type FailedImportItemMergeMode = 'add' | 'replace' | 'none';

export default interface FailedImportItemMerge {
  readonly clientItem: Readonly<CartItem>,
  readonly serverItem: Readonly<CartItem>,
  readonly mode: FailedImportItemMergeMode
}
