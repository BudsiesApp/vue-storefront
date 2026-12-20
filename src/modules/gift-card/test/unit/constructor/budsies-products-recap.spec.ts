import Vue from 'vue';
import {
  mockDispatch,
  mockGetters,
  mockProducts,
  selectField,
  selectValue,
  chooseRadio,
  renderPage,
  renderProductPage,
  resetPageState,
  profiles
} from './constructor-fixtures';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const cartOptions = () => mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')
  .map(call => call[1].productToAdd.product_option.extension_attributes);

describe('Budsies gift card constructor: products, grouped upgrades, recap and delivery', () => {
  const profile = profiles[1];

  beforeEach(resetPageState);

  it('shows the three products with only current catalog prices and the more detailed one under its own heading', async () => {
    const wrapper = await renderPage(profile);
    const selection = wrapper.find('.constructor-selection');
    const groups = selection.findAll('._products-group');
    expect(groups.wrappers.map(group => group.findAll('._product-option').length)).toEqual([2, 1]);
    expect(groups.at(1).find('._other-title').text()).toBe('Looking for something more detailed?');
    expect(selection.findAll('._product-name').wrappers.map(name => name.text())).toEqual(['Budsie', 'Selfie', 'Specialty Commission']);
    expect(selection.findAll('._product-price').wrappers.map(price => price.text())).toEqual(['$139.00', '$129.95', '$299.00']);
    expect(selection.find('del').exists()).toBe(false);
    expect(selection.find('._memorial').exists()).toBe(false);
    expect(selection.text()).not.toContain('lost a pet');
    expect(selection.find('._help').text()).toBe('Choose your own gift card amount.');
    wrapper.destroy();
  });

  it('restores the grouped upgrade preference after an amount or a commission', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:CA', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderProductPage(profile);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
    expect(wrapper.find('.constructor-summary').text()).toContain('$50.00');
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/shipping|upgrades|rounding/i);
    await chooseRadio(wrapper, 'product', 'commission');
    expect(wrapper.find('.constructor-upgrades').exists()).toBe(false);
    expect(wrapper.find('.constructor-summary').text()).toContain('Specialty Commission');
    expect(wrapper.find('.constructor-summary').text()).toContain('Our most detailed plushie');
    await chooseRadio(wrapper, 'product', 'budsie');
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('value')).toBe(2);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(true);
    expect(selectField(wrapper, 'constructor-country')?.props('value')).toBe('CA');
    wrapper.destroy();
  });

  it('keeps the design order and sends no memorial answer even for marked designs, on every gift path', async () => {
    const designs = [31, 32, 33].map(id => ({
      id, title: `Card ${id}`, image_path: '/card.png', width: 580, height: 387, elements: [], is_memorial: id === 33
    }));
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100, gift_card_images_data: designs }
    };
    for (const path of ['calculated', 'preset', 'other']) {
      mockDispatch.mockClear();
      const wrapper = await renderProductPage(profile);
      if (path === 'preset') await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
      if (path === 'other') {
        await wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
        await wrapper.find('#constructor-custom-amount').setValue('117');
      }
      await wrapper.find('[data-next]').trigger('click');
      expect((wrapper.vm as any).pickerDesigns.map((design: any) => design.id)).toEqual([31, 32, 33]);
      expect((wrapper.vm as any).designId).toBe(31);
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await wrapper.find('[data-submit]').trigger('click');
      await flush();
      expect(cartOptions()).toHaveLength(1);
      expect(cartOptions()[0]).not.toHaveProperty('budsies_gift_card_memorial_answer');
      expect(cartOptions()[0]).toHaveProperty('am_giftcard_options');
      expect(Object.prototype.hasOwnProperty.call(cartOptions()[0], 'budsies_gift_card_builder_choices')).toBe(path === 'calculated');
      wrapper.destroy();
    }
  });

  it('does not check the recipient calendar for Christmas delivery', async () => {
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      deliveryTime: '07:00',
      timezones: [
        { value: 'Pacific/Auckland', label: 'New Zealand time' },
        { value: 'America/Los_Angeles', label: 'Pacific time' }
      ]
    });
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2026-12-25T14:00:00Z'));
    const wrapper = await renderProductPage(profile);
    try {
      await wrapper.find('[data-next]').trigger('click');
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await chooseRadio(wrapper, 'delivery', 'christmas');
      await selectValue(wrapper, 'constructor-timezone', 'Pacific/Auckland');
      await wrapper.find('[data-submit]').trigger('click');
      await flush();
      expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });

  it('updates the recap, recipient copy and placeholders while retaining choices', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Personalize & send');
    expect(wrapper.find('._heading ._step.-done').exists()).toBe(true);
    const mini = () => wrapper.find('.constructor-mini-summary');
    const placeholder = () => wrapper.find('#constructor-message').attributes('placeholder');
    expect(mini().find('._recap strong').text()).toBe('Your gift:');
    expect(mini().find('._title').text()).toBe('1 Budsie · no upgrades');
    expect(mini().find('._value-amount').text()).toBe('$155.00');
    expect(mini().find('._balance').text()).toContain('They get the full balance');
    expect(placeholder()).toBe("Merry Christmas, sweetie! Can't wait to see what you draw. Love you!");
    expect(wrapper.find('.constructor-delivery').text()).toContain('When should they get it?');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(mini().find('._balance').text()).toContain('Alex gets the full balance');
    expect(wrapper.find('.constructor-delivery').text()).toContain('When should Alex get it?');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(wrapper.find('.constructor-delivery').text()).toContain("Alex's time zone");
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().find('._title').text()).toBe('2 Budsies · popular upgrades');
    expect((wrapper.find('input[name=delivery][value=christmas]').element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'product', 'selfie');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().find('._title').text()).toBe('2 Selfies · popular upgrades');
    expect(placeholder()).toBe("Merry Christmas, sweetie! Can't wait to see which photo you pick. Love you!");
    wrapper.destroy();
  });

  it('uses drawing examples for commission and neutral examples for amounts without losing text', async () => {
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderProductPage(profile);
    await chooseRadio(wrapper, 'product', 'commission');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toContain('what you draw');
    expect(wrapper.find('.constructor-mini-summary ._title').text()).toBe('1 Specialty Commission');
    await wrapper.find('#constructor-message').setValue('My message');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary ._title').text()).toBe('2 Specialty Commissions');
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('My message');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toBe("Merry Christmas, sweetie! Can't wait to see what you create. Love you!");
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('My message');
    wrapper.destroy();
  });
});
