import { createCartHarness, createServerItem } from '../fixtures/cart-harness';
import { CartService } from '@vue-storefront/core/data-resolver';
import productChecksum from '../../../helpers/productChecksum';
import * as types from '../../../store/mutation-types';

const choice = (selection: number) => ({ extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [selection] }] } });
const selectionOf = (item) => Number(item.product_option.extension_attributes.bundle_options[0].option_selections[0]);
const bundle = (id: number, data = {}) => createServerItem(id, 'bundle', { product_type: 'bundle', product_option: choice(11), ...data });

describe('cart changes made while a synchronization is running', () => {
  let cart: ReturnType<typeof createCartHarness>;
  let requests: string[];

  const line = (sku: string) => cart.cartItems().find(item => item.sku === sku);
  const sentItems = () => jest.mocked(CartService.updateItem).mock.calls.map(([, item]) => item as any);
  const sync = () => cart.store.dispatch('cart/sync', { forceClientState: true });
  const setQuantity = (sku: string, qty: number) => cart.store.commit(`cart/${types.CART_UPD_ITEM}`, { product: line(sku), qty });
  const edit = (sku: string, changes: Record<string, any>) => cart.store.dispatch('cart/editItem', { product: { ...line(sku), ...changes }, waitForTotalsUpdate: true });
  const replaceItemsFromAnotherTab = (update = (items: any[]) => items) => cart.store.commit(
    `cart/${types.CART_LOAD_CART}`,
    update(JSON.parse(JSON.stringify(cart.cartItems())))
  );
  const quantityBecomes = (sku: string, qty: number) => new Promise<void>(resolve => {
    const stop = cart.store.watch(() => line(sku)?.qty === qty, isReached => { if (isReached) { stop(); resolve(); } });
  });

  function acceptUpdate (item) {
    let magentoItem = cart.magentoItems.find(({ item_id }) => item_id === item.item_id);
    if (!magentoItem) {
      magentoItem = createServerItem(100 + cart.magentoItems.length, item.sku, { product_type: cart.catalog[item.sku].type_id });
      cart.magentoItems.push(magentoItem);
    }
    Object.assign(magentoItem, { qty: item.qty, product_option: item.product_option });
    return { resultCode: 200, result: JSON.parse(JSON.stringify(magentoItem)) } as any;
  }

  function holdNextUpdate () {
    let accept!: () => void;
    let reject!: () => void;
    const started = new Promise<void>(resolve => {
      jest.mocked(CartService.updateItem).mockImplementationOnce((_, item: any) => {
        requests.push(`send ${item.sku}`);
        resolve();
        return new Promise(resolve => {
          accept = () => resolve(acceptUpdate(item));
          reject = () => resolve({ resultCode: 400, result: 'Rejected' } as any);
        });
      });
    });
    return { started, accept: () => accept(), reject: () => reject() };
  }

  function getMagentoTotals () {
    return { resultCode: 200, result: {
      base_grand_total: 10, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: 10, base_discount_amount: 0, quote_currency_code: 'USD',
      items: cart.magentoItems.map(({ item_id, qty }) => ({ item_id, qty }))
    } } as any;
  }

  function holdNextTotals () {
    let respond!: () => void;
    jest.mocked(CartService.getTotals).mockReturnValueOnce(new Promise(resolve => {
      const olderTotals = getMagentoTotals();
      respond = () => resolve(olderTotals);
    }));
    return { respond };
  }

  beforeEach(() => {
    jest.resetAllMocks();
    cart = createCartHarness();
    requests = [];
    const readCart = jest.mocked(CartService.getItems).getMockImplementation() as () => Promise<any>;
    jest.mocked(CartService.getItems).mockImplementation(async () => {
      requests.push('read');
      return readCart();
    });
    jest.mocked(CartService.updateItem).mockImplementation(async (_, item: any) => {
      requests.push(`send ${item.sku}`);
      return acceptUpdate(item);
    });
    jest.mocked(CartService.getTotals).mockImplementation(async () => getMagentoTotals());
    cart.syncTotals.mockImplementation(({ dispatch }) => dispatch('overrideServerTotals', {}));
  });

  it('keeps the accepted choice when another tab replaces the items during a rejected update', async () => {
    cart.magentoItems = [bundle(1)];
    await cart.pull();
    const update = holdNextUpdate();
    const edited = edit('bundle', { product_option: choice(12) });
    await update.started;

    replaceItemsFromAnotherTab();
    update.reject();
    await expect(edited).rejects.toThrow();

    expect(selectionOf(line('bundle'))).toBe(11);
    expect(line('bundle').isModified).toBe(false);

    await cart.changeQuantity('bundle', 3);
    expect(sentItems()).toHaveLength(2);
    expect(sentItems()[1]).toMatchObject({ item_id: 1, qty: 3 });
    expect(selectionOf(sentItems()[1])).toBe(11);
  });

  it.each([
    ['choices', { product_option: choice(12) }, { qty: 1, selection: 12 }],
    ['quantity', { qty: 5 }, { qty: 5, selection: 11 }]
  ])('leaves an item whose %s changed during the synchronization to its own synchronization', async (_, changes, expected) => {
    cart.magentoItems = [createServerItem(1, 'simple'), bundle(2)];
    await cart.pull();
    requests = [];
    const update = holdNextUpdate();
    const first = cart.changeQuantity('simple', 2);
    await update.started;
    const second = edit('bundle', changes);

    update.accept();
    await Promise.all([first, second]);

    expect(requests).toEqual(['read', 'send simple', 'read', 'send bundle']);
    expect(sentItems()[0]).toMatchObject({ item_id: 1, qty: 2 });
    for (const item of [sentItems()[1], line('bundle'), cart.magentoItems[1]]) {
      expect({ qty: item.qty, selection: selectionOf(item) }).toEqual(expected);
    }
    expect(line('simple').qty).toBe(2);
    expect(cart.cartItems().map(({ isModified }) => isModified)).toEqual([false, false]);
  });

  it('keeps an item that is missing in Magento when it was changed during the synchronization', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), bundle(2)];
    await cart.pull();
    cart.magentoItems.pop();
    const update = holdNextUpdate();
    const first = cart.changeQuantity('simple', 2);
    await update.started;
    const second = edit('bundle', { qty: 2 });

    update.accept();
    await Promise.all([first, second]);

    expect(cart.cartItems()).toMatchObject([{ sku: 'simple', qty: 2 }, { sku: 'bundle', qty: 2 }]);
    expect(cart.magentoItems).toMatchObject([{ sku: 'simple', qty: 2 }, { sku: 'bundle', qty: 2 }]);
  });

  it('sends a unit added while the previous quantity is being sent', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();
    const update = holdNextUpdate();
    setQuantity('simple', 2);
    const first = sync();
    await update.started;
    const added = quantityBecomes('simple', 3);
    const second = cart.add({ ...cart.catalog.simple, qty: 1 });
    await added;

    cart.magentoItems[0].qty = 2;
    await cart.store.dispatch('cart/overrideServerTotals', {});
    expect(line('simple').qty).toBe(3);

    update.accept();
    await Promise.all([first, second]);

    expect(sentItems().map(({ qty }) => qty)).toEqual([2, 3]);
    expect(cart.magentoItems).toMatchObject([{ item_id: 1, qty: 3 }]);
    expect(cart.cartItems()).toMatchObject([{ server_item_id: 1, qty: 3, isModified: false }]);
  });

  it.each([
    ['quantity', { qty: 2 }, { qty: 2, selection: 11 }],
    ['choices', { product_option: choice(12) }, { qty: 1, selection: 12 }]
  ])('updates a first-time addition whose %s changed while it was being added', async (_, changes, expected) => {
    const update = holdNextUpdate();
    const product = { ...cart.catalog.bundle, qty: 1, product_option: choice(11) };
    const first = cart.add({ ...product, checksum: productChecksum(product) });
    await update.started;
    const second = edit('bundle', changes);

    update.accept();
    await Promise.all([first, second]);

    expect(sentItems().map(({ item_id }) => item_id)).toEqual([undefined, 100]);
    expect(cart.magentoItems).toHaveLength(1);
    expect(cart.cartItems()).toHaveLength(1);
    expect(line('bundle')).toMatchObject({ server_item_id: 100, isModified: false });
    for (const item of [line('bundle'), cart.magentoItems[0]]) {
      expect({ qty: item.qty, selection: selectionOf(item) }).toEqual(expected);
    }
  });

  it.each([
    ['a higher quantity and other choices', { qty: 5, product_option: choice(12) }],
    ['a lower quantity and other choices', { qty: 1, product_option: choice(12) }],
    ['a higher quantity', { qty: 5 }],
    ['a lower quantity', { qty: 1 }]
  ])('sends an edit with %s once', async (_, changes) => {
    cart.magentoItems = [bundle(1, { qty: 3 }), createServerItem(2, 'simple')];
    await cart.pull();

    await edit('bundle', changes);

    const expected = { qty: changes.qty, selection: 'product_option' in changes ? 12 : 11 };
    expect(sentItems()).toHaveLength(1);
    for (const item of [sentItems()[0], line('bundle'), cart.magentoItems[0]]) {
      expect({ qty: item.qty, selection: selectionOf(item) }).toEqual(expected);
    }
  });

  it('keeps a quantity that waits to be sent when an older totals response arrives', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();
    const older = holdNextTotals();
    const totals = cart.store.dispatch('cart/overrideServerTotals', {});
    setQuantity('simple', 2);

    older.respond();
    await totals;
    expect(line('simple')).toMatchObject({ qty: 2, totals: { qty: 1 } });

    await sync();
    expect(cart.magentoItems[0].qty).toBe(2);
  });

  it('returns an item changed again during a rejected update to its accepted state and does not resend it', async () => {
    cart.magentoItems = [bundle(1)];
    await cart.pull();
    const update = holdNextUpdate();
    const first = edit('bundle', { qty: 2 });
    await update.started;
    const second = edit('bundle', { qty: 3, product_option: choice(12) });

    update.reject();
    await expect(first).rejects.toThrow();
    await second;
    await sync();

    expect(sentItems()).toHaveLength(1);
    expect(line('bundle')).toMatchObject({ qty: 1, isModified: false });
    expect(selectionOf(line('bundle'))).toBe(11);
  });

  it('sends a change that a recorded cart hash already includes, without keeping the cart busy', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();
    requests = [];
    setQuantity('simple', 2);
    cart.store.commit(`cart/${types.CART_SET_ITEMS_HASH}`, cart.store.getters['cart/getCurrentCartHash']);
    jest.mocked(CartService.getItems).mockResolvedValueOnce({ resultCode: 500 } as any);

    await sync();

    expect(line('simple')).toMatchObject({ qty: 2, isModified: true });
    expect(cart.store.getters['cart/isCartBusy']).toBe(false);
    expect(cart.store.getters['cart/isTotalsSyncRequired']).toBe(false);
    expect(requests).toEqual([]);

    await sync();
    await sync();
    expect(requests).toEqual(['read', 'send simple']);
    expect(cart.store.state.cart.itemsAfterPlatformTotals[1].qty).toBe(2);
  });

  it('ignores totals requested before an accepted change while another item is still being sent', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'other')];
    await cart.pull();
    const older = holdNextTotals();
    const totals = cart.store.dispatch('cart/overrideServerTotals', {});
    setQuantity('simple', 2);
    setQuantity('other', 2);
    const simpleUpdate = holdNextUpdate();
    const first = sync();
    await simpleUpdate.started;
    const otherUpdate = holdNextUpdate();
    simpleUpdate.accept();
    await otherUpdate.started;

    older.respond();
    await totals;
    expect(line('simple')).toMatchObject({ qty: 2, isModified: false });

    const added = quantityBecomes('simple', 3);
    const second = cart.add({ ...cart.catalog.simple, qty: 1 });
    await added;
    otherUpdate.accept();
    await Promise.all([first, second]);

    expect(sentItems().map(({ sku, qty }) => [sku, qty])).toEqual([['simple', 2], ['other', 2], ['simple', 3]]);
    expect(cart.magentoItems).toMatchObject([{ sku: 'simple', qty: 3 }, { sku: 'other', qty: 2 }]);
    expect(cart.cartItems()).toMatchObject([{ sku: 'simple', qty: 3 }, { sku: 'other', qty: 2 }]);
    expect(cart.store.state.cart.itemsAfterPlatformTotals).toMatchObject({ 1: { qty: 3 }, 2: { qty: 2 } });
  });

  it('gets new totals when the cart disappears after one of its changes was accepted', async () => {
    cart.magentoItems = [createServerItem(1, 'simple'), createServerItem(2, 'other')];
    await cart.pull();
    const older = holdNextTotals();
    const totals = cart.store.dispatch('cart/overrideServerTotals', {});
    setQuantity('simple', 2);
    setQuantity('other', 2);
    const simpleUpdate = holdNextUpdate();
    const synchronization = sync();
    await simpleUpdate.started;
    jest.mocked(CartService.updateItem).mockResolvedValueOnce({ resultCode: 404, result: 'No such entity' } as any);
    jest.mocked(CartService.getCartToken).mockResolvedValueOnce({ resultCode: 200, result: 'new-quote' } as any);
    const reconnected = new Promise<void>(resolve => {
      const stop = cart.store.watch((_, getters) => getters['cart/getPaymentTotals'], result => { if (result) { stop(); resolve(); } });
    });
    simpleUpdate.accept();
    await synchronization;
    older.respond();
    await totals;
    await reconnected;

    expect(cart.store.getters['cart/getCartToken']).toBe('new-quote');
    expect(cart.store.state.cart.itemsAfterPlatformTotals).toMatchObject({ 1: { qty: 2 }, 2: { qty: 1 } });
  });

  it('refreshes product details without returning an item to its state before the product search', async () => {
    cart.magentoItems = [createServerItem(1, 'simple')];
    await cart.pull();
    cart.catalog.simple.name = 'Renamed';
    let finishSearch!: () => void;
    cart.pendingSearch = new Promise(resolve => { finishSearch = resolve; });
    const refresh = cart.store.dispatch('cart/updateItemsProductData');

    replaceItemsFromAnotherTab(([item]) => [{ ...item, qty: 4, isModified: true }]);
    finishSearch();
    await refresh;

    expect(cart.cartItems().map(({ name, qty, isModified }) => ({ name, qty, isModified }))).toEqual([{ name: 'Renamed', qty: 4, isModified: true }]);
  });
});
