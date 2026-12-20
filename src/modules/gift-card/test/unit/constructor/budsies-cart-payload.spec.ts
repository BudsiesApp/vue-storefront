import {
  mockPush,
  mockDispatch,
  mockProduct,
  mockProducts,
  mockGetters,
  selectValue,
  chooseRadio,
  renderProductPage,
  resetPageState,
  profiles
} from './constructor-fixtures';
import Vue from 'vue';
import ServerError from 'src/modules/shared/types/server-error';
import { CARD_FORMAT } from 'src/modules/gift-card/helpers/card-text-fit';

jest.mock('../../../helpers/card-glyphs', () => ({
  ...jest.requireActual('../../../helpers/card-glyphs'),
  loadCardFonts: () => Promise.resolve(),
  measureCardGlyph: () => 500
}));

describe('Budsies Gift card constructor page: cart payload', () => {
  const profile = profiles[1];

  beforeEach(resetPageState);

  it('submits commission with its bundle SKU and no upgrades', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderProductPage(profile);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'product', 'commission');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes).toMatchObject({
      am_giftcard_options: { am_giftcard_amount: 0, am_giftcard_amount_custom: 320 },
      budsies_gift_card_builder_choices: { product_sku: 'specialtyCommission_bundle', quantity: 1, upgrade_codes: [], shipping_country: 'US' }
    });
    wrapper.destroy();
  });

  it('previews the empty optional message with its placeholder in both steps and submits it empty', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: {
        ...mockProducts.am_gift_card,
        gift_card_images_data: [{
          id: 61,
          title: 'Christmas 2026: Layout A OG',
          image_path: '/card.png',
          width: 580,
          height: 387,
          card_format: CARD_FORMAT,
          elements: [{ name: 'message', pos_x: 300, pos_y: 100, width: 205, height: 56, font_family: 'MontserratMediumItalic', font_size: 26, line_height: 38, color: '#535353' }]
        }]
      }
    };
    const flush = () => new Promise(resolve => setTimeout(resolve, 0));
    const placeholder = 'Your message will appear here.';
    const wrapper = await renderProductPage(profile);
    await flush();
    expect(wrapper.find('._summary .constructor-preview').text()).toBe(placeholder);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    await wrapper.find('#constructor-message').setValue('Merry Christmas');
    expect(wrapper.find('.constructor-preview').text()).toBe('Merry Christmas');
    await wrapper.find('#constructor-message').setValue('');
    expect(wrapper.find('.constructor-preview').text()).toBe(placeholder);
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await flush();
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_message).toBe('');
    wrapper.destroy();
  });

  it('submits a quick pick as a custom amount without remembered product choices', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.findAll('.constructor-selection ._amounts button').at(2).trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    const attributes = add[1].productToAdd.product_option.extension_attributes;
    expect(attributes.am_giftcard_options).toMatchObject({ am_giftcard_amount: 0, am_giftcard_amount_custom: 150 });
    expect(attributes).not.toHaveProperty('budsies_gift_card_builder_choices');
    wrapper.destroy();
  });

  it('prevents duplicate adds from the two submit actions while pending', async () => {
    let finish: (value: any) => void = () => {};
    mockDispatch.mockImplementation((name: string) => name === 'cart/addItem'
      ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({}));
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')).toHaveLength(1);
    finish({});
    await new Promise(resolve => setTimeout(resolve, 0));
    wrapper.destroy();
  });

  it('updates the valuation, retains choices between steps and sends them as builder choices', async () => {
    const wrapper = await renderProductPage(profile);
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('max')).toBe(5);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(false);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(wrapper.text()).toContain('$470.00');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(wrapper.text()).not.toContain('Covers two Budsies');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect(wrapper.find('input[name="sender_email"]').exists()).toBe(false);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const extensionAttributes = mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')[0][1].productToAdd
      .product_option.extension_attributes;
    expect(extensionAttributes.budsies_gift_card_builder_choices).toEqual({
      product_sku: 'CustomBudsie1_bundle',
      quantity: 2,
      upgrade_codes: ['faux_furs', 'sneak_peek'],
      shipping_country: 'US'
    });
    expect(extensionAttributes.am_giftcard_options).not.toHaveProperty('am_giftcard_covers');
    wrapper.destroy();
  });

  it('adds no page notification when the cart reported a server rejection', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    mockDispatch.mockImplementation((name: string) =>
      name === 'cart/addItem' ? Promise.reject(new ServerError('rejected')) : Promise.resolve({})
    );
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('notification/spawnNotification', expect.anything());
    wrapper.destroy();
  });

  it('stays on the page with the inputs and shows the error when the cart rejects the card locally', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    const rejection = { type: 'error', message: 'The product is out of stock and cannot be added to the cart!' };
    mockDispatch.mockImplementation((name: string) =>
      Promise.resolve(name === 'cart/addItem' ? { clientNotifications: [rejection] } : {})
    );
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', rejection);
    expect(mockPush).not.toHaveBeenCalled();
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect(wrapper.find('[data-submit]').attributes('disabled')).toBeUndefined();
    wrapper.destroy();
  });

  it('validates required fields and sends one card, preventing concurrent submissions', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    const add = wrapper.find('[data-submit]');
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-recipient').setValue('Alex ');
    await Vue.nextTick();
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex ');
    await wrapper.find('#constructor-recipient').setValue(' Alex Smith ');
    await wrapper.find('#constructor-email').setValue('invalid');
    await wrapper.find('#constructor-sender').setValue('Sam Lee ');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.text()).toContain('Please, provide the correct email address');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-message').setValue('x'.repeat(240));
    expect(wrapper.find('#constructor-message').attributes('maxlength')).toBe('240');
    expect(wrapper.text()).toContain('240 / 240');
    let finish: (value: any) => void = () => {};
    mockDispatch.mockImplementation((name: string) =>
      name === 'cart/addItem'
        ? new Promise(resolve => {
            finish = resolve;
          })
        : Promise.resolve({})
    );
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    await add.trigger('click');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')).toHaveLength(1);
    expect(mockDispatch).toHaveBeenCalledWith(
      'cart/addItem',
      expect.objectContaining({
        productToAdd: expect.objectContaining({
          qty: 1,
          product_option: {
            extension_attributes: {
              am_giftcard_options: expect.objectContaining({
                am_giftcard_amount_custom: 155,
                am_giftcard_recipient_name: 'Alex Smith',
                am_giftcard_sender_name: 'Sam Lee'
              }),
              budsies_gift_card_builder_choices: {
                product_sku: 'CustomBudsie1_bundle',
                quantity: 1,
                upgrade_codes: [],
                shipping_country: 'US'
              }
            }
          }
        })
      })
    );
    finish({});
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockPush).toHaveBeenCalledWith({ name: 'detailed-cart' });
    wrapper.destroy();
  });
});
