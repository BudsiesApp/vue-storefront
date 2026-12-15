import { Logger } from '@vue-storefront/core/lib/logger'
import { StorageManager } from '@vue-storefront/core/lib/storage-manager'

import { CampaignContent } from '../types/CampaignContent.interface';
import { CAMPAIGN_CONTENT } from '../types/local-storage-key';
import { SN_PROMOTION_PLATFORM } from '../types/StoreMutations';

export function persistCampaignContent (campaignContent?: CampaignContent): Promise<void> {
  const storage = StorageManager.get(SN_PROMOTION_PLATFORM);

  if (!campaignContent) {
    return storage.removeItem(CAMPAIGN_CONTENT);
  }

  return storage
    .setItem(CAMPAIGN_CONTENT, campaignContent)
    .catch((reason) => {
      Logger.error(reason)()
    });
}
