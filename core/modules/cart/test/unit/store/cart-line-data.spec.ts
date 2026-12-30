import { createCartHarness, createServerItem } from '../fixtures/cart-harness';
import { CartService } from '@vue-storefront/core/data-resolver';
import { ProductService } from '@vue-storefront/core/data-resolver/ProductService';
import config from 'config';
import cloneDeep from 'lodash-es/cloneDeep';

const defaultConfig = jest.requireActual('../../../../../../config/default.json');
const category = [{ category_id: 5, name: 'Accessories' }];
// The catalog API returns configurable children without their names and pictures
const collar = {
  id: 4,
  sku: 'collar-blue',
  parentSku: 'collar',
  name: 'Collar',
  image: '/collar.jpg',
  thumbnail: '/collar.jpg',
  type_id: 'configurable',
  category,
  configurable_children: [{ sku: 'collar-blue' }, { sku: 'collar-red' }]
};
const blueCollar = { id: 5, sku: 'collar-blue', name: 'Collar | Blue', image: '/blue.jpg', thumbnail: '/blue.jpg', type_id: 'simple' };
const blueLine = { sku: 'collar-blue', parentSku: 'collar', name: 'Collar | Blue', image: '/blue.jpg', thumbnail: '/blue.jpg', category };
const collarItem = () => createServerItem(2, 'collar-blue', { name: 'Collar', product_type: 'configurable' });

describe('product data of cart lines', () => {
  let cart: ReturnType<typeof createCartHarness>;

  beforeEach(() => {
    jest.clearAllMocks();
    cart = createCartHarness();
    Object.assign(config, {
      entities: cloneDeep(defaultConfig.entities),
      products: defaultConfig.products,
      cart: { ...config.cart, productsAreReconfigurable: defaultConfig.cart.productsAreReconfigurable }
    });
    cart.catalog.simple.category = category;
    cart.catalog['collar-blue'] = blueCollar;
    cart.configured['collar-blue'] = collar;
  });

  it.each([
    ['simple', { sku: 'simple', name: 'Simple', category }],
    ['collar-blue', blueLine]
  ])('gives an added %s its product data', async (sku, line) => {
    await cart.add({ ...(sku === 'simple' ? cart.catalog.simple : collar) });

    expect(cart.cartItems()).toMatchObject([line]);
  });

  it('adds a variant whose own product cannot be loaded under the name and picture it has', async () => {
    delete cart.catalog['collar-blue'];

    await cart.add({ ...collar });

    expect(cart.cartItems()).toMatchObject([{ sku: 'collar-blue', name: 'Collar', image: '/collar.jpg', category }]);
  });

  it('gives pulled lines their product data', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), collarItem()];

    await cart.pull();

    expect(cart.cartItems()).toMatchObject([{ sku: 'simple', name: 'Simple', category }, blueLine]);
  });

  it('keeps the name and picture of a line when the variant\'s own product cannot be loaded again', async () => {
    cart.magentoItems = [collarItem()];
    await cart.pull();
    jest.mocked(ProductService.getProductByKey).mockRejectedValueOnce(new Error('search failed'));

    await cart.pull();

    expect(cart.cartItems()).toMatchObject([blueLine]);
  });

  it('keeps the variant of a pulled line when the catalog selects an available sibling', async () => {
    cart.configured['collar-blue'] = { ...collar, sku: 'collar-red', options: [{ label: 'Color', value: 'Red' }] };
    cart.magentoItems = [collarItem()];

    await cart.pull();

    expect(cart.cartItems()).toMatchObject([blueLine]);
    expect(cart.cartItems()[0].options).toBeUndefined();
  });

  it('completes a line without product details on a repeat add while the search is down', async () => {
    cart.magentoItems = [collarItem()];
    cart.isSearchDown = true;
    await cart.pull();

    await cart.add({ ...collar, qty: 1 });
    await cart.settle();

    // The variant's own product is out of reach too, so the line has the added product's name
    expect(cart.cartItems()).toMatchObject([{ sku: 'collar-blue', name: 'Collar', category, server_item_id: 2, qty: 2 }]);
  });

  it('completes the line of an add confirmed by a pull while the search is down', async () => {
    cart.isSearchDown = true;
    jest.mocked(CartService.updateItem).mockImplementationOnce(async () => {
      cart.magentoItems = [collarItem()];
      throw new Error('response lost');
    });

    await cart.add({ ...collar, qty: 1 });
    await cart.settle();

    expect(cart.cartItems()).toMatchObject([{ sku: 'collar-blue', name: 'Collar', category, server_item_id: 2, qty: 1 }]);
    expect(CartService.updateItem).toHaveBeenCalledTimes(1);
  });

  it('says whether an add made a new line or raised a quantity', async () => {
    const messages = async () => (await cart.add({ ...cart.catalog.simple })).clientNotifications.map(({ message }) => message);

    expect(await messages()).toEqual(['Product has been added to the cart!']);
    expect(await messages()).toEqual(['Product quantity has been updated!']);
  });
});
