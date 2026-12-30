import {
  mockPush,
  mockCommit,
  mockDispatch,
  mockProducts,
  mockGetters,
  selectValue,
  chooseRadio,
  renderPage,
  renderProductPage,
  flush,
  fillNames,
  resetPageState,
  profileCases,
  openDelivery
} from './constructor-fixtures';
import Vue from 'vue';
import ServerError from 'src/modules/shared/types/server-error';
import { CARD_FORMAT } from 'src/modules/gift-card/helpers/card-text-fit';

jest.mock('../../../helpers/card-glyphs', () => ({
  ...jest.requireActual('../../../helpers/card-glyphs'),
  loadCardFonts: () => Promise.resolve(),
  measureCardGlyph: () => 500
}));


describe.each(profileCases)('Gift card constructor page: cart payload: %s', (_name, profile) => {
  beforeEach(resetPageState);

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
    const placeholder = 'Your message will appear here.';
    const wrapper = await renderPage(profile);
    await flush();
    expect(wrapper.find('.constructor-preview').text()).toBe(placeholder);
    await wrapper.find('#constructor-message').setValue('Merry Christmas');
    expect(wrapper.find('.constructor-preview').text()).toBe('Merry Christmas');
    await wrapper.find('#constructor-message').setValue('');
    expect(wrapper.find('.constructor-preview').text()).toBe(placeholder);
    await fillNames(wrapper, 'Alex', 'Sam');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(wrapper.find('.constructor-preview').text()).toBe(placeholder);
    await chooseRadio(wrapper, 'product', profile.productId);
    await openDelivery(wrapper);
    expect(wrapper.find('.constructor-preview').text()).toBe(placeholder);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await flush();
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_message).toBe('');
    wrapper.destroy();
  });

  it('submits a quick pick as a custom amount without remembered product choices', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find(profile.quickPickUpgradeInput).setChecked();
    await wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    const attributes = add[1].productToAdd.product_option.extension_attributes;
    expect(attributes.am_giftcard_options).toMatchObject({ am_giftcard_amount: 0, am_giftcard_amount_custom: 200 });
    expect(attributes.budsies_gift_card_builder_choices).toEqual({ email_to: 'recipient' });
    wrapper.destroy();
  });

  it('prevents duplicate adds from the two submit actions while pending', async () => {
    let finish: (value: any) => void = () => {};
    mockDispatch.mockImplementation((name: string) => name === 'cart/addItem'
      ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({}));
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.find('[data-bar-action]').trigger('click');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')).toHaveLength(1);
    finish({ savedItem: {} });
    await new Promise(resolve => setTimeout(resolve, 0));
    wrapper.destroy();
  });

  it('updates the valuation, retains choices between steps and sends them as builder choices', async () => {
    const wrapper = await renderProductPage(profile);
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('max')).toBe(5);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(false);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(wrapper.text()).toContain(profile.retainedTotal);
    await openDelivery(wrapper);
    expect(wrapper.text()).not.toContain(profile.coversText);
    await wrapper.find('[data-edit]').trigger('click');
    await openDelivery(wrapper);
    expect(wrapper.find('.constructor-preview-panel').text()).toContain('For Alex');
    expect(wrapper.find('input[name="sender_email"]').exists()).toBe(false);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const extensionAttributes = mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')[0][1].productToAdd
      .product_option.extension_attributes;
    expect(extensionAttributes.budsies_gift_card_builder_choices).toEqual({
      product_sku: profile.builderSku,
      quantity: 2,
      upgrade_codes: profile.retainedUpgradeCodes,
      shipping_country: 'US',
      email_to: 'recipient',
      include_shipping_and_tax: true
    });
    expect(extensionAttributes.am_giftcard_options).not.toHaveProperty('am_giftcard_covers');
    wrapper.destroy();
  });

  it('shows the server message of a rejected add, which the notification list keeps single', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    mockDispatch.mockImplementation((name: string) =>
      name === 'cart/addItem' ? Promise.reject(new ServerError('rejected')) : Promise.resolve({})
    );
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch.mock.calls.filter(([name]) => name === 'notification/spawnNotification'))
      .toEqual([['notification/spawnNotification', expect.objectContaining({ type: 'danger', message: 'rejected' })]]);
    wrapper.destroy();
  });

  it('stays on the page with the inputs and shows the error when the cart rejects the card locally', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    const rejection = { type: 'error', message: 'The product is out of stock and cannot be added to the cart!' };
    mockDispatch.mockImplementation((name: string) =>
      Promise.resolve(name === 'cart/addItem' ? { clientNotifications: [rejection] } : {})
    );
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', rejection);
    expect(mockPush).not.toHaveBeenCalled();
    expect(wrapper.find('.constructor-preview-panel').text()).toContain('For Alex');
    expect(wrapper.find('[data-submit]').attributes('disabled')).toBeUndefined();
    wrapper.destroy();
  });

  it('validates the address and sends one trimmed card, preventing concurrent submissions', async () => {
    const wrapper = await renderPage(profile);
    await fillNames(wrapper, ' Alex Smith ', 'Sam Lee ');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    await chooseRadio(wrapper, 'product', profile.productId);
    await openDelivery(wrapper);
    const add = wrapper.find('[data-submit]');
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-email').setValue('invalid');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.text()).toContain('Please, provide the correct email address');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-email').setValue('alex@example.com');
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
              ...profile.memorialAttributes,
              budsies_gift_card_builder_choices: {
                product_sku: profile.builderSku,
                quantity: 1,
                upgrade_codes: [],
                shipping_country: 'US',
                email_to: 'recipient',
                include_shipping_and_tax: true
              }
            }
          }
        })
      })
    );
    finish({ savedItem: {} });
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockPush).toHaveBeenCalledWith({ name: 'detailed-cart' });
    wrapper.destroy();
  });
});
