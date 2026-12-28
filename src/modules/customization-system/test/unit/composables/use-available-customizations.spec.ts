import { mount } from '@vue/test-utils';
import { defineComponent, nextTick } from 'vue';

import { useAvailableCustomizations } from '../../../composables/use-available-customizations';
import { useCustomizationState } from '../../../composables/use-customization-state';
import { Customization } from '../../../types/customization.interface';
import { OptionValue } from '../../../types/option-value.interface';
import { CustomizationType } from '../../../types/customization-type';
import { WidgetType } from '../../../types/widget-type';

function value (id: string, extra: Partial<OptionValue> = {}): OptionValue {
  return { id, sn: 0, isEnabled: true, isDefault: false, ...extra };
}

function customization (id: string, displayWidget: WidgetType, values?: OptionValue[]): Customization {
  return {
    id,
    sn: 0,
    isEnabled: true,
    type: CustomizationType.OPTION,
    optionData: { displayWidget, values }
  } as any;
}

function setup (customizations: Customization[], shouldRemoveAutomatically?: boolean) {
  let result!: ReturnType<typeof useCustomizationState> & ReturnType<typeof useAvailableCustomizations>;

  mount(defineComponent({
    setup () {
      const state = useCustomizationState();
      const available = useAvailableCustomizations(
        { value: customizations } as any,
        state.selectedOptionValuesIds,
        state.customizationOptionValue,
        state.updateCustomizationOptionValue,
        undefined,
        shouldRemoveAutomatically
      );

      result = { ...state, ...available };

      return {};
    },
    render: h => h('div')
  }));

  return result;
}

describe('useAvailableCustomizations', () => {
  it('removes disabled checkbox values and keeps typed text and uploaded images', () => {
    const image = [{ id: 'file', url: 'image.jpg' }];
    const result = setup([
      customization('checkbox', WidgetType.CHECKBOX, [value('disabled', { isEnabled: false })]),
      customization('breed', WidgetType.SEARCH_FIELD, [value('listed')]),
      customization('image', WidgetType.IMAGE_UPLOAD)
    ]);
    result.customizationOptionValue.value = { checkbox: ['disabled'], breed: 'Typed breed', image: image as any };

    result.removeAllUnavailableOptionValues();

    expect(result.customizationOptionValue.value).toEqual({ breed: 'Typed breed', image });
  });

  it('removes a selection that depends on a removed one regardless of state order', () => {
    const result = setup([
      customization('dependent', WidgetType.DROPDOWN, [
        value('color', { availabilityRules: { forActivatedOptionValueIds: ['disabled'] } })
      ]),
      customization('parent', WidgetType.DROPDOWN, [value('disabled', { isEnabled: false })])
    ]);
    result.customizationOptionValue.value = { dependent: 'color', parent: 'disabled' };

    result.removeAllUnavailableOptionValues();

    expect(result.customizationOptionValue.value).toEqual({});
  });

  it('removes nothing automatically when turned off', async () => {
    const result = setup([
      customization('addons', WidgetType.DROPDOWN, [value('disabled', { isEnabled: false }), value('enabled')])
    ], false);
    result.customizationOptionValue.value = { addons: ['disabled'] };
    await nextTick();
    result.customizationOptionValue.value = { addons: ['disabled', 'enabled'] };
    await nextTick();

    expect(result.customizationOptionValue.value).toEqual({ addons: ['disabled', 'enabled'] });
  });
});
