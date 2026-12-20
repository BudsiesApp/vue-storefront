import { computed, Ref } from 'vue';
import { ConstructorCatalogItem, constructorValuation } from '../helpers/constructor-catalog';
import { ConstructorConfig, ConstructorProductDefinition, ConstructorTranslate } from '../helpers/constructor-config';

export function useConstructorSummary (config: ConstructorConfig, state: {
  amountChoice: Ref<string>,
  item: Ref<ConstructorCatalogItem | undefined>,
  quantity: Ref<number>,
  product: Ref<ConstructorProductDefinition | undefined>,
  productLabel: Ref<string>,
  upgradeName: Ref<string>,
  country: Ref<string>,
  selectedStateName: Ref<string>,
  upgradesEnabled: Ref<boolean>,
  ratesStatus: Ref<string>,
  valuation: Ref<ReturnType<typeof constructorValuation> | undefined>,
  upgradesPrice: Ref<number>,
  formatDisplay: (usd: number) => string,
  translate: ConstructorTranslate
}) {
  const { amountChoice, item, quantity, product, productLabel, upgradeName, country, selectedStateName, upgradesEnabled, ratesStatus,
    valuation, upgradesPrice, formatDisplay, translate } = state;
  const finalPrice = (price: { regular: number; special: number | null }) => price.special ?? price.regular;
  const destination = () => selectedStateName.value || country.value;
  const feeRows = (value: NonNullable<typeof valuation.value> | undefined) => {
    if (config.shippingDisplay === 'combined') {
      return [
        {
          key: 'shipping',
          label: translate('Shipping & taxes · {country}', { country: destination() }),
          amount: value ? formatDisplay((value.shippingCents + value.taxCents) / 100) : '—',
          detail: ''
        },
        ...(value?.roundingCents
          ? [{ key: 'rounding', label: translate('Rounded up to the nearest $5'), amount: formatDisplay(value.roundingCents / 100), detail: '' }]
          : [])
      ];
    }
    return [
      {
        key: 'shipping',
        label: translate('Shipping · {country}', { country: destination() }),
        amount: value ? formatDisplay(value.shippingCents / 100) : '—',
        detail: ''
      },
      {
        key: 'taxes',
        label: translate('Estimated taxes · {country}', { country: destination() }),
        amount: value ? formatDisplay(value.taxCents / 100) : '—',
        detail: ''
      }
    ];
  };
  return computed(() => {
    if (amountChoice.value || !item.value) return [];
    const multiple = quantity.value > 1;
    const label = (name: string) => multiple ? translate('{quantity} × {name}', { quantity: String(quantity.value), name }) : name;
    const each = (value: number) => multiple ? translate('{price} each', { price: formatDisplay(value) }) : '';
    const productDetail = product.value?.summaryDetail
      ? translate(product.value.summaryDetail)
      : each(finalPrice(item.value.price));
    return [
      {
        key: 'product',
        label: label(productLabel.value),
        detail: productDetail,
        amount: formatDisplay(Math.round(finalPrice(item.value.price) * 100) * quantity.value / 100)
      },
      ...(upgradesEnabled.value && item.value.upgrades.length
        ? [{
          key: 'upgrades',
          label: config.copy.summaryUpgradesLabel ? translate(config.copy.summaryUpgradesLabel) : upgradeName.value,
          detail: '',
          amount: formatDisplay(upgradesPrice.value * quantity.value)
        }]
        : []),
      ...(ratesStatus.value === 'ready' || ratesStatus.value === 'loading' ? feeRows(valuation.value) : [])
    ];
  });
}
