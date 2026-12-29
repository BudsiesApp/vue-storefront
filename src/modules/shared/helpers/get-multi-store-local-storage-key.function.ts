import config from 'config';
import { currentStoreView } from '@vue-storefront/core/lib/multistore'

const { storeViews } = config;

export function getMultiStoreLocalStorageKey (path: string): string {
  const { multistore, commonCache } = storeViews;
  const storeView = currentStoreView();

  let storePrefix = 'shop';

  if ((!multistore && storeView.storeCode) || (multistore && !commonCache)) {
    storePrefix = storeView.storeCode + '-' + storePrefix;
  }

  return `${storePrefix}/${path}`;
}
