import { adaptConstructorEstimate } from '../../helpers/constructor-estimate';

const estimate = () => ({
  goods_tax_rate: 11.75,
  shipping_tax_rate: 0,
  rates: Array.from({ length: 5 }, (_, index) => ({
    qty: index + 1,
    methods: [{ price: 20 }, { price: 6.95 + index }]
  }))
});

describe('constructor estimate adapter', () => {
  it('selects the cheapest price in cents for every quantity and preserves independent tax rates', () => {
    expect(adaptConstructorEstimate(estimate())).toEqual({
      goodsTaxRate: 11.75,
      shippingTaxRate: 0,
      prices: { 1: 695, 2: 795, 3: 895, 4: 995, 5: 1095 }
    });
  });

  it('represents an empty method list as unavailable', () => {
    const data = estimate();
    data.rates[2].methods = [];
    expect(adaptConstructorEstimate(data).prices[3]).toBeNull();
  });

  it.each([undefined, -1, 'bad'])('rejects invalid tax rate %s', rate => {
    const data = estimate();
    data.goods_tax_rate = rate as number;
    expect(() => adaptConstructorEstimate(data)).toThrow();
    data.goods_tax_rate = 0;
    data.shipping_tax_rate = rate as number;
    expect(() => adaptConstructorEstimate(data)).toThrow();
  });

  it('rejects missing quantities and non-numeric prices', () => {
    const data = estimate();
    data.rates.pop();
    expect(() => adaptConstructorEstimate(data)).toThrow();
    const invalid = estimate();
    invalid.rates[0].methods[0].price = 'bad' as any;
    expect(() => adaptConstructorEstimate(invalid)).toThrow();
  });
});
