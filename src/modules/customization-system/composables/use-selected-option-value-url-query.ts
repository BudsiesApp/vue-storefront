import { useRoute, useRouter } from '@vue-storefront/core/application-services';
import { computed, nextTick, Ref, watch } from 'vue';

import { formatQueryList, QueryListPair } from '@vue-storefront/core/helpers/query-list';
import Product from 'core/modules/catalog/types/Product';

import { CustomizationOptionValue } from '../types/customization-option-value';
import { CustomizationStateItem } from '../types/customization-state-item.interface';
import { Customization } from '../types/customization.interface';
import { isFileUploadValue } from '../types/is-file-upload-value.typeguard';
import { OptionValue } from '../types/option-value.interface';
import { canSelectMultipleOptionValues } from '../helpers/can-select-multiple-option-values';
import { customizationQueryList, readCustomizationRouteQuery } from '../helpers/customization-query';
import { getDefaultValue } from '../helpers/get-default-option-value';

export function useSelectedOptionValueUrlQuery (
  customizations: Ref<Customization[]>,
  availableOptionValues: Ref<OptionValue[]>,
  customizationOptionValue: Ref<Record<string, CustomizationOptionValue>>,
  currentProduct: Ref<Product | undefined>,
  mergeCustomizationState: (payload: CustomizationStateItem[]) => void,
  removeUnavailableOptionValues: () => Record<string, CustomizationOptionValue>,
  updateCustomizationOptionValue: (payload: { customizationId: string, value: CustomizationOptionValue }) => void
) {
  const applicationRouter = useRouter();
  const currentRoute = useRoute();
  const currentProductSku = computed<string | undefined>(() => {
    return currentProduct.value?.sku;
  });

  const showInUrlQueryCustomizations = computed<Customization[]>(() => {
    const relatedCustomizations: Customization[] = [];

    // TODO: temporary - current TS version don't handle `value` type right in this case
    for (const customization of customizations.value) {
      if ((customization as Customization).optionData?.showInUrlQuery) {
        relatedCustomizations.push((customization as Customization));
      }
    }

    return relatedCustomizations;
  });

  const availableOptionValueDictionary = computed<Record<string, OptionValue>>(() => {
    const dictionary: Record<string, OptionValue> = {};

    for (const optionValue of availableOptionValues.value) {
      dictionary[optionValue.id] = optionValue;
    }

    return dictionary;
  });
  const selectedPairsList = computed<string>(() => {
    const pairs: QueryListPair[] = [];

    for (const customization of showInUrlQueryCustomizations.value) {
      const selectedValue = customizationOptionValue.value[customization.id];

      if (!customization.optionData?.sku || !selectedValue || isFileUploadValue(selectedValue)) {
        continue;
      }

      for (const id of Array.isArray(selectedValue) ? selectedValue : [selectedValue]) {
        const optionValueSku = availableOptionValueDictionary.value[id]?.sku;

        if (optionValueSku) {
          pairs.push([customization.optionData.sku, optionValueSku]);
        }
      }
    }

    return formatQueryList(pairs);
  });

  let ownFullPath: string | undefined;

  function unhandledCustomizationsFilter (customizationId: string): boolean {
    return !!showInUrlQueryCustomizations.value.find((customization) => customization.id === customizationId);
  }

  function updateQuery () {
    if (!currentProduct.value || typeof window === 'undefined') {
      return;
    }

    const customization = selectedPairsList.value || undefined;
    const hasLegacyNames = customizationQueryList.legacyNames.some((name) => name in currentRoute.query);

    if (!hasLegacyNames && currentRoute.query.customization === customization) {
      return;
    }

    const query = { ...currentRoute.query };

    for (const name of customizationQueryList.legacyNames) {
      delete query[name];
    }

    if (customization) {
      query.customization = customization;
    } else {
      delete query.customization;
    }

    applicationRouter.replace({ query, hash: currentRoute.hash }, ({ fullPath }) => {
      ownFullPath = fullPath;
    });
  }

  function scrollToTop (): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  }

  function getCustomizationStateFromQuery (): CustomizationStateItem[] {
    const customizationStateItems: CustomizationStateItem[] = [];
    const selections = readCustomizationRouteQuery(currentRoute.query);

    for (const customization of showInUrlQueryCustomizations.value) {
      if (!customization.optionData?.sku) {
        continue;
      }

      const selectedValuesSkus = selections.filter(([option]) => option === customization.optionData?.sku).map(([, value]) => value);

      if (!selectedValuesSkus.length) {
        continue;
      }

      const relatedOptionValues: OptionValue[] = [];

      for (const sku of selectedValuesSkus) {
        const optionValue = customization.optionData.values?.find((value) => value.sku?.toLowerCase() === sku.toLowerCase());

        if (optionValue && availableOptionValueDictionary.value[optionValue.id] &&
          !relatedOptionValues.some(value => value.id === optionValue.id)) {
          relatedOptionValues.push(optionValue);
        }
      }

      if (!relatedOptionValues.length) {
        continue;
      }

      const maxValuesCount = customization.optionData.maxValuesCount;
      const selectedIds = relatedOptionValues.map(item => item.id);
      const limitedIds = maxValuesCount > 0 ? selectedIds.slice(0, maxValuesCount) : selectedIds;
      const value = limitedIds.length > 1 ? limitedIds : limitedIds[0];

      if (!value) {
        continue;
      }

      customizationStateItems.push({
        customization_id: customization.id,
        value: value
      });
    }

    return customizationStateItems;
  }

  function updateCustomizationOptionValueFromQuery (): void {
    const customizationStateItemsForUpdate = getCustomizationStateFromQuery().filter(
      ({ customization_id: customizationId, value }) => value !== customizationOptionValue.value[customizationId]
    );

    if (customizationStateItemsForUpdate.length === 0) {
      return;
    }

    mergeCustomizationState(customizationStateItemsForUpdate);
    removeUnavailableOptionValues();
    scrollToTop();
  }

  function setMissingDefaultValues (): void {
    for (const customization of showInUrlQueryCustomizations.value) {
      if (customizationOptionValue.value[customization.id]) {
        continue;
      }

      const availableValues = customization.optionData?.values?.filter(
        ({ id }) => !!availableOptionValueDictionary.value[id]
      ) || [];

      updateCustomizationOptionValue({
        customizationId: customization.id,
        value: getDefaultValue(
          availableValues,
          undefined,
          canSelectMultipleOptionValues(customization),
          !!customization.optionData?.isRequired
        )
      });
    }
  }

  // Runs without awaiting in between: watchers must not see the options empty,
  // or they would remove entries that depend on the selected design.
  function applyDestination (): void {
    const previousPairsList = selectedPairsList.value;

    for (const { id } of showInUrlQueryCustomizations.value) {
      updateCustomizationOptionValue({ customizationId: id, value: undefined });
    }

    mergeCustomizationState(getCustomizationStateFromQuery());
    setMissingDefaultValues();
    removeUnavailableOptionValues();

    if (selectedPairsList.value !== previousPairsList) {
      scrollToTop();
    }
  }

  updateCustomizationOptionValueFromQuery();

  watch(
    selectedPairsList,
    updateQuery,
    {
      immediate: true
    }
  );

  watch(
    () => currentRoute.fullPath,
    async (fullPath) => {
      const isOwnUpdate = fullPath === ownFullPath;
      ownFullPath = undefined;

      if (isOwnUpdate) {
        return;
      }

      applyDestination();
      await nextTick();

      if (currentRoute.fullPath === fullPath) {
        updateQuery();
      }
    }
  );

  watch(
    currentProductSku,
    (newValue, oldValue) => {
      if (!newValue || newValue === oldValue) {
        return;
      }

      updateCustomizationOptionValueFromQuery();
    }
  );

  return {
    unhandledCustomizationsFilter
  }
}
