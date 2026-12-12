import { adaptShippingAndTaxRates } from '../../helpers/constructor-shipping-and-tax-rates';

const rates = () => ({
  goods_tax_rate: 11.75,
  shipping_tax_rate: 0,
  region_tax_rates: [
    { region_id: 12, goods_tax_rate: 11.75, shipping_tax_rate: 0 },
    { region_id: 13, goods_tax_rate: 9, shipping_tax_rate: 7.5 },
    { region_id: 14, goods_tax_rate: 0, shipping_tax_rate: 0 }
  ],
  shipping_rates: Array.from({ length: 5 }, (_, index) => ({
    qty: index + 1,
    methods: [{ price: 20 }, { price: 6.95 + index }]
  }))
});

describe('constructor shipping and tax rates adapter', () => {
  it('selects the cheapest price in cents for every quantity and preserves independent tax rates', () => {
    expect(adaptShippingAndTaxRates(rates())).toEqual({
      goodsTaxRate: 11.75,
      shippingTaxRate: 0,
      regionTaxRates: {
        12: { goodsTaxRate: 11.75, shippingTaxRate: 0 },
        13: { goodsTaxRate: 9, shippingTaxRate: 7.5 },
        14: { goodsTaxRate: 0, shippingTaxRate: 0 }
      },
      prices: { 1: 695, 2: 795, 3: 895, 4: 995, 5: 1095 }
    });
  });

  it('represents an empty method list as unavailable', () => {
    const data = rates();
    data.shipping_rates[2].methods = [];
    expect(adaptShippingAndTaxRates(data).prices[3]).toBeNull();
  });

  it.each([undefined, -1, 'bad'])('rejects invalid tax rate %s', rate => {
    const data = rates();
    data.goods_tax_rate = rate as number;
    expect(() => adaptShippingAndTaxRates(data)).toThrow();
    data.goods_tax_rate = 0;
    data.shipping_tax_rate = rate as number;
    expect(() => adaptShippingAndTaxRates(data)).toThrow();
  });

  it('adapts an empty regional list', () => {
    const data = rates();
    data.region_tax_rates = [];
    expect(adaptShippingAndTaxRates(data).regionTaxRates).toEqual({});
  });

  it.each([undefined, -1, 'bad'])('rejects invalid regional rate %s', rate => {
    for (const field of ['goods_tax_rate', 'shipping_tax_rate'] as const) {
      const data = rates();
      data.region_tax_rates[1][field] = rate as number;
      expect(() => adaptShippingAndTaxRates(data)).toThrow();
    }
  });

  it.each([undefined, 1.5, 'bad'])('rejects invalid region id %s', id => {
    const data = rates();
    data.region_tax_rates[0].region_id = id as number;
    expect(() => adaptShippingAndTaxRates(data)).toThrow();
  });

  it('rejects a missing regional list', () => {
    const data: any = rates();
    delete data.region_tax_rates;
    expect(() => adaptShippingAndTaxRates(data)).toThrow();
  });

  it('rejects missing quantities and non-numeric prices', () => {
    const data = rates();
    data.shipping_rates.pop();
    expect(() => adaptShippingAndTaxRates(data)).toThrow();
    const invalid = rates();
    invalid.shipping_rates[0].methods[0].price = 'bad' as any;
    expect(() => adaptShippingAndTaxRates(invalid)).toThrow();
  });
});
