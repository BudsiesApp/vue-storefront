import rootStore from '@vue-storefront/core/store'

import { parseLocalStorageValue } from 'src/modules/shared';
import { checkMultiStoreLocalStorageKey } from 'src/modules/shared/helpers/check-multi-store-local-storage-key.function';
import { getMultiStoreLocalStorageKey } from 'src/modules/shared/helpers/get-multi-store-local-storage-key.function';

import { CAMPAIGN_CONTENT, CAMPAIGN_TOKEN, LAST_BANNER_VERSION, PRODUCTION_SPOT_COUNTDOWN_EXPIRATION_DATE } from '../types/local-storage-key';
import { applyAfterAppMount } from './wait-for-app-mount';
import { SET_CAMPAIGN_CONTENT, SET_CAMPAIGN_TOKEN, SET_LAST_BANNER_VERSION_CLOSED_BY_USER, SET_PRODUCTION_SPOT_COUNTDOWN_EXPIRATION_DATE, SN_PROMOTION_PLATFORM } from '../types/StoreMutations';

const clearItem = (mutationName: string) => {
  rootStore.commit(
    mutationName,
    undefined
  );
}

const expirationDateMutationName = `${SN_PROMOTION_PLATFORM}/${SET_PRODUCTION_SPOT_COUNTDOWN_EXPIRATION_DATE}`;
const campaignContentMutationName = `${SN_PROMOTION_PLATFORM}/${SET_CAMPAIGN_CONTENT}`;
const campaignTokenMutationName = `${SN_PROMOTION_PLATFORM}/${SET_CAMPAIGN_TOKEN}`;
const lastBannerVersionMutationName = `${SN_PROMOTION_PLATFORM}/${SET_LAST_BANNER_VERSION_CLOSED_BY_USER}`;

function commitStoredValue (mutationName: string, key: string) {
  const value = parseLocalStorageValue(localStorage[key]);

  if (!value) {
    clearItem(mutationName);
    return;
  }

  rootStore.commit(
    mutationName,
    value
  );
}

function synchronizeStoredValue (mutationName: string, key: string) {
  if (mutationName === campaignContentMutationName) {
    applyAfterAppMount(() => commitStoredValue(mutationName, key));
    return;
  }

  commitStoredValue(mutationName, key);
}

function synchronizeAllStoredValues () {
  const itemByMutationName = {
    [expirationDateMutationName]: PRODUCTION_SPOT_COUNTDOWN_EXPIRATION_DATE,
    [campaignContentMutationName]: CAMPAIGN_CONTENT,
    [campaignTokenMutationName]: CAMPAIGN_TOKEN,
    [lastBannerVersionMutationName]: LAST_BANNER_VERSION
  };

  for (const [mutationName, item] of Object.entries(itemByMutationName)) {
    synchronizeStoredValue(
      mutationName,
      getMultiStoreLocalStorageKey(`${SN_PROMOTION_PLATFORM}/${item}`)
    );
  }
}

export function getItemsFromStorage ({ key }: StorageEvent) {
  if (!key) {
    // The event can arrive after this tab has saved newer values.
    synchronizeAllStoredValues();
    return;
  }

  let mutationName: string | undefined;

  const isExpirationDateChanged = checkMultiStoreLocalStorageKey(
    key,
    `${SN_PROMOTION_PLATFORM}/${PRODUCTION_SPOT_COUNTDOWN_EXPIRATION_DATE}`
  );
  const isCampaignContentChanged = checkMultiStoreLocalStorageKey(
    key,
    `${SN_PROMOTION_PLATFORM}/${CAMPAIGN_CONTENT}`
  );
  const isCampaignTokenChanged = checkMultiStoreLocalStorageKey(
    key,
    `${SN_PROMOTION_PLATFORM}/${CAMPAIGN_TOKEN}`
  );
  const isLastBannerVersionChanged = checkMultiStoreLocalStorageKey(
    key,
    `${SN_PROMOTION_PLATFORM}/${LAST_BANNER_VERSION}`
  );

  if (isExpirationDateChanged) {
    mutationName = expirationDateMutationName;
  }

  if (isCampaignContentChanged) {
    mutationName = campaignContentMutationName;
  }

  if (isCampaignTokenChanged) {
    mutationName = campaignTokenMutationName;
  }

  if (isLastBannerVersionChanged) {
    mutationName = lastBannerVersionMutationName;
  }

  if (!mutationName) {
    return;
  }

  synchronizeStoredValue(mutationName, key);
}
