export interface TaxRatePair {
  goodsTaxRate: number;
  shippingTaxRate: number;
}

export interface ShippingAndTaxRates extends TaxRatePair {
  regionTaxRates: Record<number, TaxRatePair>;
  prices: Record<number, number | null>;
}

interface ExternalShippingAndTaxRates {
  goods_tax_rate: number;
  shipping_tax_rate: number;
  region_tax_rates: { region_id: number; goods_tax_rate: number; shipping_tax_rate: number }[];
  shipping_rates: { qty: number; methods: { price: number }[] }[];
}

export function adaptShippingAndTaxRates (data: ExternalShippingAndTaxRates): ShippingAndTaxRates {
  const validRate = (rate: number) => Number.isFinite(rate) && rate >= 0;
  if (!validRate(data.goods_tax_rate) || !validRate(data.shipping_tax_rate)) {
    throw new Error('Invalid shipping and tax rates');
  }
  const regionTaxRates: Record<number, TaxRatePair> = {};
  for (const region of data.region_tax_rates) {
    if (!validRate(region.goods_tax_rate) || !validRate(region.shipping_tax_rate)) {
      throw new Error('Invalid shipping and tax rates');
    }
    regionTaxRates[region.region_id] = { goodsTaxRate: region.goods_tax_rate, shippingTaxRate: region.shipping_tax_rate };
  }
  const prices: Record<number, number | null> = {};
  for (let quantity = 1; quantity <= 5; quantity++) {
    const entry = data.shipping_rates.find(rate => rate.qty === quantity);
    if (!entry || entry.methods.some(method => !Number.isFinite(method.price))) {
      throw new Error('Invalid shipping and tax rates');
    }
    prices[quantity] = entry.methods.length
      ? Math.round(Math.min(...entry.methods.map(method => method.price)) * 100)
      : null;
  }
  return { goodsTaxRate: data.goods_tax_rate, shippingTaxRate: data.shipping_tax_rate, regionTaxRates, prices };
}

export function shippingRatesKey (sku: string, countryId: string, upgradeSku?: string): string {
  return `${sku}:${countryId}${upgradeSku ? ':' + upgradeSku : ''}`;
}
