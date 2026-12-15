import { useRoute, useRouter } from '@vue-storefront/core/application-services';
import { computed, Ref, watch } from 'vue';

import Product from 'core/modules/catalog/types/Product';

import { CustomizationOptionValue } from '../types/customization-option-value';
import { CustomizationStateItem } from '../types/customization-state-item.interface';
import { Customization } from '../types/customization.interface';
import { isFileUploadValue } from '../types/is-file-upload-value.typeguard';
import { OptionValue } from '../types/option-value.interface';
import { readCustomizationRouteQuery } from '../helpers/customization-query';
import { legacyCustomizationQueryNames } from '../helpers/legacy-customization-query-names';

export function useSelectedOptionValueUrlQuery (
  customizations: Ref<Customization[]>,
  availableOptionValues: Ref<OptionValue[]>,
  customizationOptionValue: Ref<Record<string, CustomizationOptionValue>>,
  currentProduct: Ref<Product | undefined>,
  mergeCustomizationState: (payload: CustomizationStateItem[]) => void,
  removeUnavailableOptionValues: () => Record<string, CustomizationOptionValue>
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
  const showInUrlQueryData = computed<Record<string, string | null | undefined | string[]>>(() => {
    const dictionary: Record<string, string | undefined | null | string[]> = {};

    for (const customization of showInUrlQueryCustomizations.value) {
      if (!customization.optionData?.sku) {
        continue;
      }

      const selectedValue = customizationOptionValue.value[customization.id];

      if (!selectedValue || isFileUploadValue(selectedValue)) {
        dictionary[customization.optionData.sku] = undefined;
        continue;
      }

      const optionValuesIds = Array.isArray(selectedValue) ? selectedValue : [selectedValue];
      const optionValuesSkus: string[] = [];

      for (const id of optionValuesIds) {
        const optionValueSku = availableOptionValueDictionary.value[id]?.sku;

        if (optionValueSku) {
          optionValuesSkus.push(optionValueSku);
        }
      }

      if (optionValuesSkus.length === 0) {
        dictionary[customization.optionData.sku] = undefined;
        continue;
      }

      if (optionValuesSkus.length === 1) {
        dictionary[customization.optionData.sku] = optionValuesSkus[0];
        continue;
      }

      dictionary[customization.optionData.sku] = optionValuesSkus;
    }

    return dictionary;
  });

  const queryString = computed<string>(() => {
    return JSON.stringify(showInUrlQueryData.value);
  });

  const routeQuery = computed<Record<string, string | undefined |(string | null)[]>>(() => {
    return currentRoute.query;
  });

  function unhandledCustomizationsFilter (customizationId: string): boolean {
    return !!showInUrlQueryCustomizations.value.find((customization) => customization.id === customizationId);
  }

  function updateQuery () {
    if (!currentProduct.value || !customizations.value.length || typeof window === 'undefined') {
      return;
    }

    const pairs: string[] = [];
    for (const [option, selected] of Object.entries(showInUrlQueryData.value)) {
      for (const value of Array.isArray(selected) ? selected : [selected]) {
        if (value) pairs.push(`${option}.${value}`);
      }
    }
    const query = { ...currentRoute.query };
    for (const name of legacyCustomizationQueryNames) delete query[name];
    for (const name of Object.keys(showInUrlQueryData.value)) delete query[name];
    if (pairs.length) query.customization = pairs;
    else delete query.customization;
    const currentPairs = currentRoute.query.customization;
    const normalized = currentPairs == null ? [] : Array.isArray(currentPairs) ? currentPairs : [currentPairs];
    if (JSON.stringify(normalized) === JSON.stringify(pairs) &&
      ![...legacyCustomizationQueryNames, ...Object.keys(showInUrlQueryData.value)].some((name) => name in currentRoute.query)) return;
    applicationRouter.replace({ query, hash: currentRoute.hash });
  }

  function updateCustomizationOptionValueFromQuery (): void {
    const customizationStateItemsForUpdate: CustomizationStateItem[] = [];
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

      if (value === customizationOptionValue.value[customization.id]) {
        continue;
      }

      customizationStateItemsForUpdate.push({
        customization_id: customization.id,
        value: value
      });

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }
    }

    if (customizationStateItemsForUpdate.length === 0) {
      return;
    }

    mergeCustomizationState(customizationStateItemsForUpdate);
    removeUnavailableOptionValues();
  }

  updateCustomizationOptionValueFromQuery();

  watch(
    queryString,
    updateQuery,
    {
      immediate: true
    }
  );

  watch(
    routeQuery,
    () => {
      updateCustomizationOptionValueFromQuery();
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
