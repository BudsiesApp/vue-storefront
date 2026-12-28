import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, ref } from 'vue';

import { useAvailableCustomizations } from '../../../composables/use-available-customizations';
import { useCustomizationState } from '../../../composables/use-customization-state';
import { useCustomizationsBundleOptions } from '../../../composables/use-customizations-bundle-options';
import { useCustomizationsOptionsDefaultValue } from '../../../composables/use-customizations-options-default-value';
import { useExistingCartItemCleanup } from '../../../composables/use-existing-cart-item-cleanup';
import { Customization } from '../../../types/customization.interface';
import { CustomizationType } from '../../../types/customization-type';
import { WidgetType } from '../../../types/widget-type';

function customization (
  id: string,
  bundleOptionId: number,
  valueIds: string[],
  { isEnabled = true, disabledValueIds = [] as string[] } = {}
): Customization {
  return {
    id,
    bundleOptionId,
    isEnabled,
    sn: 0,
    type: CustomizationType.OPTION,
    optionData: {
      displayWidget: WidgetType.CHECKBOX,
      isRequired: true,
      maxValuesCount: 5,
      values: valueIds.map((valueId, index) => ({
        id: valueId,
        bundleOptionItemId: Number(valueId),
        sn: index,
        isDefault: false,
        isEnabled: !disabledValueIds.includes(valueId)
      }))
    }
  } as any;
}

async function setup (items: Customization[], cartItemState?: Record<string, string[]>, initialItems = items) {
  const customizations = ref<Customization[]>(initialItems);
  const existingCartItem = ref<any>(cartItemState && {
    extension_attributes: {
      customization_state: Object.entries(cartItemState)
        .map(([customization_id, value]) => ({ customization_id, value, quantity: 1 }))
    }
  });
  let state!: ReturnType<typeof useCustomizationState>;
  let bundle!: ReturnType<typeof useCustomizationsBundleOptions>;

  mount(defineComponent({
    setup () {
      state = useCustomizationState(existingCartItem);
      const available = useAvailableCustomizations(
        customizations,
        state.selectedOptionValuesIds,
        state.customizationOptionValue,
        state.updateCustomizationOptionValue
      );
      useExistingCartItemCleanup(existingCartItem, customizations, available.removeAllUnavailableOptionValues);
      bundle = useCustomizationsBundleOptions(customizations, state.customizationOptionValue, available.availableOptionValues);
      useCustomizationsOptionsDefaultValue(
        available.availableCustomizations,
        available.customizationAvailableOptionValues,
        state.customizationOptionValue,
        state.updateCustomizationOptionValue
      );

      return {};
    },
    render: h => h('div')
  }));

  await nextTick();

  return {
    customizations,
    state,
    getStates: () => state.customizationOptionValue.value,
    getSelections: () => Object.values(bundle.bundleOptions.value).flatMap(option => option.option_selections)
  };
}

describe('useExistingCartItemCleanup', () => {
  it('removes a disabled value and a disabled customization from states and bundle options', async () => {
    const { getStates, getSelections } = await setup([
      customization('addons', 1, ['1', '2', '3'], { disabledValueIds: ['1'] }),
      customization('disabled', 2, ['4', '5'], { isEnabled: false })
    ], { addons: ['1', '2'], disabled: ['4'] });

    expect(getStates()).toEqual({ addons: ['2'] });
    expect(getSelections()).toEqual([2]);
  });

  it('keeps an item with nothing disabled', async () => {
    const { getStates, getSelections } = await setup([
      customization('addons', 1, ['1', '2', '3'])
    ], { addons: ['1', '2'] });

    expect(getStates()).toEqual({ addons: ['1', '2'] });
    expect(getSelections()).toEqual([1, 2]);
  });

  it('leaves a required customization without a default empty', async () => {
    const { getStates, getSelections } = await setup([
      customization('size', 1, ['1', '2', '3'], { disabledValueIds: ['1'] })
    ], { size: ['1'] });

    expect(getStates()).toEqual({});
    expect(getSelections()).toEqual([]);
  });

  it('keeps the state while the product is loading and cleans it when the product arrives', async () => {
    const items = [customization('addons', 1, ['1', '2', '3'], { disabledValueIds: ['1'] })];
    const { customizations, getStates } = await setup(items, { addons: ['1', '2'] }, []);

    expect(getStates()).toEqual({ addons: ['1', '2'] });

    customizations.value = items;
    await nextTick();

    expect(getStates()).toEqual({ addons: ['2'] });
  });

  it('removes nothing without an existing cart item', async () => {
    // A disabled checkbox value next to nothing else would only be removed by the cleanup
    const { state, getStates } = await setup([
      customization('addons', 1, ['1', '2'], { disabledValueIds: ['1'] })
    ]);
    state.updateCustomizationOptionValue({ customizationId: 'addons', value: ['1'] });
    await nextTick();

    expect(getStates()).toEqual({ addons: ['1'] });
  });
});
