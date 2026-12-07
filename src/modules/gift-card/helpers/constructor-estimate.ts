export interface ConstructorEstimate {
  goodsTaxRate: number;
  shippingTaxRate: number;
  prices: Record<number, number | null>;
}

interface ExternalEstimate {
  goods_tax_rate: number;
  shipping_tax_rate: number;
  rates: { qty: number; methods: { price: number }[] }[];
}

export function adaptConstructorEstimate (data: ExternalEstimate): ConstructorEstimate {
  const validRate = (rate: number) => Number.isFinite(rate) && rate >= 0;
  if (!validRate(data.goods_tax_rate) || !validRate(data.shipping_tax_rate)) {
    throw new Error('Invalid shipping estimate');
  }
  const prices: Record<number, number | null> = {};
  for (let quantity = 1; quantity <= 5; quantity++) {
    const entry = data.rates.find(rate => rate.qty === quantity);
    if (!entry || entry.methods.some(method => !Number.isFinite(method.price))) {
      throw new Error('Invalid shipping estimate');
    }
    prices[quantity] = entry.methods.length
      ? Math.round(Math.min(...entry.methods.map(method => method.price)) * 100)
      : null;
  }
  return { goodsTaxRate: data.goods_tax_rate, shippingTaxRate: data.shipping_tax_rate, prices };
}
