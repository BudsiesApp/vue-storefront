import { ref } from 'vue';

import { useCustomizationsPrice } from '../../../composables/use-customizations-price';

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ getters: { 'product/getProductBySkuDictionary': {}, 'localized-prices': {} } })
}));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ PRODUCT_LOCALIZED_PRICE_DICTIONARY: 'localized-prices' }));
jest.mock('src/modules/shared', () => ({
  PriceHelper: {
    getFinalPrice: price => price.regular,
    getTotalPriceForProductPrices: prices => prices.reduce((sum, price) => sum + price.regular, 0)
  }
}));

function customization (id: string, isEnabled: boolean, price: number): any {
  return {
    id,
    isEnabled,
    optionData: { isRequired: true, values: [{ id: `${id}-value`, isEnabled: true, price }] }
  };
}

describe('useCustomizationsPrice', () => {
  it('adds the lowest price only of an enabled required customization without a selection', () => {
    const { totalPrice } = useCustomizationsPrice(
      ref([customization('disabled', false, 10), customization('enabled', true, 25)]),
      ref({})
    );

    expect(totalPrice.value).toEqual(25);
  });
});
