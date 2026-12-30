import { computed, nextTick, onMounted, ref, Ref, watch } from 'vue';
import { Mutex } from 'async-mutex';

import { StorageManager } from '@vue-storefront/core/lib/storage-manager';
import { Logger } from '@vue-storefront/core/lib/logger';
import CartItem from 'core/modules/cart/types/CartItem';

import { CustomizationStateItem } from '../types/customization-state-item.interface';
import { STORAGE_NAME } from '../types/storage-name';
import { PersistedData } from '../types/persisted-data.interface';
import { CustomizationOptionValue } from '../types/customization-option-value';

const STORAGE_BASE_KEY = 'form-state';

export function useCustomizationStatePreservation (
  productSku: Ref<string | undefined>,
  customizationState: Ref<CustomizationStateItem[]>,
  existingCartItem: Ref<CartItem | undefined>,
  unhandledCustomizationsFilters: ((customizationId: string) => boolean)[] = [],
  canRestorePreservedData: Ref<boolean>,
  mergeCustomizationState: (state: CustomizationStateItem[]) => void,
  removeUnavailableOptionValues: () => Record<string, CustomizationOptionValue>,
  beforeCustomizationStateMerge?: (persistedData: PersistedData) => Promise<boolean>,
  afterCustomizationStateMerge?: (persistedData: PersistedData) => void,
  additionalData?: Ref<Record<string, any> | undefined> | undefined,
  onPreservedStateUnavailable?: () => void,
  resetCustomizationState?: () => void
) {
  const mutex = new Mutex();
  const canUpdateState = ref(false);
  const restorationId = ref(0);

  function isStaleRestoration (id: number): boolean {
    return id !== restorationId.value;
  }

  const storageItemKey = computed<string>(() => {
    return `${STORAGE_BASE_KEY}/${productSku.value}`;
  });

  const filterCustomizationState = (item: CustomizationStateItem): boolean => {
    return unhandledCustomizationsFilters.every(
      (filter) => !filter(item.customization_id)
    );
  }

  const filteredCustomizationState = computed<CustomizationStateItem[]>(() => {
    return customizationState.value.filter(filterCustomizationState);
  });

  async function preserveState (state: CustomizationStateItem[]): Promise<void> {
    if (!storageItemKey.value) {
      return;
    }

    const data: PersistedData = {
      customizationState: state
    }

    if (additionalData) {
      // the form has no complete draft to save
      if (!additionalData.value) {
        return;
      }

      data.additionalData = additionalData.value;
    }

    const key = storageItemKey.value;
    const mutexRelease = await mutex.acquire();

    try {
      await StorageManager.get(STORAGE_NAME).setItem(
        key,
        data
      );
    } finally {
      mutexRelease();
    }
  }

  async function removePreservedState (): Promise<void> {
    if (!storageItemKey.value) {
      return;
    }

    const key = storageItemKey.value;
    const mutexRelease = await mutex.acquire();

    try {
      await StorageManager.get(STORAGE_NAME).removeItem(
        key
      );
    } catch (error) {
      Logger.error('Unable to remove preserved customization state', error)();
    } finally {
      mutexRelease();
    }
  }

  async function getPreservedData (): Promise<PersistedData | undefined> {
    if (!storageItemKey.value) {
      return;
    }

    const key = storageItemKey.value;
    const mutexRelease = await mutex.acquire();

    try {
      const data = await new Promise<PersistedData | undefined>((resolve) => {
        try {
          const result = StorageManager.get(STORAGE_NAME).getItem(key, (error, value) => resolve(error ? undefined : value || undefined));
          result.then(value => resolve(value || undefined), () => resolve(undefined));
        } catch (error) {
          resolve(undefined);
        }
      });

      if (!Array.isArray(data?.customizationState)) return undefined;
      data.customizationState = data.customizationState.filter(filterCustomizationState);

      return data;
    } finally {
      mutexRelease();
    }
  }

  async function restorePreservedState (shouldResetState = false): Promise<void> {
    const currentRestorationId = ++restorationId.value;

    canUpdateState.value = false;
    await nextTick();

    if (isStaleRestoration(currentRestorationId)) {
      return;
    }

    if (shouldResetState && resetCustomizationState) {
      resetCustomizationState();
    }

    if (existingCartItem.value || !canRestorePreservedData.value) {
      await removePreservedState();

      if (isStaleRestoration(currentRestorationId)) {
        return;
      }

      canUpdateState.value = true;

      if (onPreservedStateUnavailable) {
        onPreservedStateUnavailable();
      }

      return;
    }

    const persistedData = await getPreservedData();

    if (isStaleRestoration(currentRestorationId)) {
      return;
    }

    if (!persistedData) {
      canUpdateState.value = true;

      if (onPreservedStateUnavailable) {
        onPreservedStateUnavailable();
      }

      return;
    }

    if (beforeCustomizationStateMerge) {
      let isSuccess: boolean;

      try {
        isSuccess = await beforeCustomizationStateMerge(persistedData);
      } catch (error) {
        Logger.error(error, 'customization-state-preservation')();

        if (!isStaleRestoration(currentRestorationId)) {
          canUpdateState.value = true;
        }

        return;
      }

      if (isStaleRestoration(currentRestorationId)) {
        return;
      }

      if (!isSuccess) {
        await removePreservedState();
        if (isStaleRestoration(currentRestorationId)) return;
        canUpdateState.value = true;

        if (onPreservedStateUnavailable) {
          onPreservedStateUnavailable();
        }

        return;
      }
    }

    mergeCustomizationState(persistedData.customizationState);
    removeUnavailableOptionValues();

    if (afterCustomizationStateMerge) {
      afterCustomizationStateMerge(persistedData);
    }

    canUpdateState.value = true;
  }

  onMounted(async () => {
    await restorePreservedState();
  });

  watch(storageItemKey, (newValue, oldValue) => {
    if (!oldValue || newValue === oldValue) {
      return;
    }

    void restorePreservedState(true);
  }, { flush: 'sync' });

  const watchProperties: Ref<any>[] = [filteredCustomizationState];

  if (additionalData) {
    watchProperties.push(additionalData);
  }

  watch(watchProperties, () => {
    if (existingCartItem.value || !canUpdateState.value) {
      return;
    }

    preserveState(filteredCustomizationState.value);
  });

  return {
    restorationSettled: computed(() => canUpdateState.value),
    getPreservedData,
    removePreservedState
  }
}
