import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';

import PriceComponent from '../../../components/global/rich-text/components/PriceComponent.vue';

interface Price { regular: number, special: number | null }

let mockPrice: Price;

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({
    getters: { prices: { 1: mockPrice }, currency: { symbol: '$' } }
  })
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  PriceHelper: {
    getFinalPrice: ({ regular, special }: Price) => special ?? regular,
    formatPrice: (value: number, symbol: string) => `${symbol}${value}`
  }
}));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ PRODUCT_LOCALIZED_PRICE_DICTIONARY: 'prices' }));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency' }));

const fullPrice = { regular: 100, special: null };
const discountedPrice = { regular: 100, special: 80 };

const createApp = (price: Price, isPromo: boolean) => {
  mockPrice = price;
  return new Vue({ render: h => h(PriceComponent, { props: { product: { id: 1 }, isPromo } }) });
};

const visibleTexts = (root: Element) => Array.from(root.children)
  .filter(element => (element as HTMLElement).style.display !== 'none')
  .map(element => [element.className, element.textContent?.trim()]);

describe('Storyblok price hydration', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['added', fullPrice, discountedPrice, true, [['_regular-price', '$100'], ['_final-price', '$80']]],
    ['removed', discountedPrice, fullPrice, true, [['_final-price', '$100']]],
    ['added to a price without promo', fullPrice, discountedPrice, false, [['_final-price', '$80']]]
  ])('keeps the server markup when a discount was %s', async (_, serverPrice, clientPrice, isPromo, expected) => {
    const error = jest.spyOn(console, 'error').mockImplementation();
    const warn = jest.spyOn(console, 'warn').mockImplementation();
    const container = document.createElement('div');
    container.innerHTML = await createRenderer().renderToString(createApp(serverPrice, isPromo));
    const root = container.firstElementChild as Element;
    const serverElements = Array.from(root.children);

    const client = createApp(clientPrice, isPromo).$mount(root);

    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.firstElementChild).toBe(root);
    expect(root.children).toHaveLength(serverElements.length);
    serverElements.forEach((element, index) => expect(root.children[index]).toBe(element));
    expect(visibleTexts(root)).toEqual(expected);
    client.$destroy();
  });
});
