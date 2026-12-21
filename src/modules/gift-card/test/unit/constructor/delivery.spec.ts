import {
  mockDispatch,
  mockEvents,
  mockProducts,
  mockGetters,
  mockSettings,
  selectField,
  selectValue,
  chooseRadio,
  renderPage,
  renderProductPage,
  flush,
  fillNames,
  pressBar,
  chooseDelivery,
  resetPageState,
  profileCases,
  openDelivery
} from './constructor-fixtures';
import Vue from 'vue';

describe.each(profileCases)('Gift card constructor page: delivery and personalization: %s', (_name, profile) => {
  beforeEach(resetPageState);

  it('defaults to the buyer, keeps each address separately and submits only the active one', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    expect(wrapper.find('#constructor-email').exists()).toBe(false);
    expect((wrapper.find('input[name=constructor-route][value=self]').element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await chooseDelivery(wrapper, 'direct');
    expect(wrapper.find('#constructor-buyer-email').exists()).toBe(false);
    expect(wrapper.find('._route-option:nth-child(2)').exists() || wrapper.text().includes('Email it to Alex')).toBe(true);
    await wrapper.find('#constructor-email').setValue('recipient@example.com');
    await chooseDelivery(wrapper, 'self');
    expect((wrapper.find('#constructor-buyer-email').element as HTMLInputElement).value).toBe('buyer@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    const options = add[1].productToAdd.product_option.extension_attributes.am_giftcard_options;
    expect(options.am_giftcard_recipient_email).toBe('buyer@example.com');
    expect(options.am_giftcard_recipient_name).toBe('Alex');
    expect(options).not.toHaveProperty('is_date_delivery');
    await chooseDelivery(wrapper, 'direct');
    expect((wrapper.find('#constructor-email').element as HTMLInputElement).value).toBe('recipient@example.com');
    wrapper.destroy();
  });

  it('keeps the address field in the same place for both destinations', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    const place = () => Array.from(wrapper.find('.constructor-fields').element.children)
      .findIndex(child => child.querySelector('#constructor-buyer-email, #constructor-email'));
    const self = place();
    await chooseDelivery(wrapper, 'direct');
    expect(place()).toBe(self);
    expect(wrapper.text()).toContain('Alex’s email');
    wrapper.destroy();
  });

  it('shows the printing guide link only below Your email and opens the same guide', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    const links = () => wrapper.findAll('[data-print-guide]');
    expect(links()).toHaveLength(1);
    expect(links().at(0).element.closest('.constructor-fields')).not.toBeNull();
    await links().at(0).trigger('click');
    expect(wrapper.find('.constructor-print-guide').text().replace(/\s+/g, ' ')).toContain('high-resolution 4 × 6 PNG to print at home or at a photo shop.');
    wrapper.find('.constructor-print-guide').findComponent({ name: 'SfModal' }).vm.$emit('close');
    await Vue.nextTick();
    await chooseDelivery(wrapper, 'direct');
    expect(links()).toHaveLength(0);
    await chooseRadio(wrapper, 'delivery', 'date');
    expect(links()).toHaveLength(0);
    await chooseRadio(wrapper, 'delivery', 'now');
    await chooseDelivery(wrapper, 'self');
    expect(links()).toHaveLength(1);
    expect(links().at(0).element.closest('.constructor-fields')).not.toBeNull();
    wrapper.destroy();
  });

  describe('newly shown Your email', () => {
    const required = 'The Your email field is required';
    async function revealBuyerEmail () {
      const wrapper = await renderProductPage(profile);
      await openDelivery(wrapper);
      await wrapper.find('#constructor-email').setValue('recipient@example.com');
      await chooseDelivery(wrapper, 'self');
      await flush();
      return wrapper;
    }

    it('shows no required error when revealed, and shows it after leaving the field empty', async () => {
      const wrapper = await revealBuyerEmail();
      expect(wrapper.find('#constructor-buyer-email').exists()).toBe(true);
      expect(wrapper.text()).not.toContain(required);
      await wrapper.find('#constructor-buyer-email').trigger('blur');
      await flush();
      expect(wrapper.text()).toContain(required);
      await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
      await flush();
      expect(wrapper.text()).not.toContain(required);
      await chooseDelivery(wrapper, 'direct');
      await chooseDelivery(wrapper, 'self');
      await wrapper.find('#constructor-buyer-email').setValue('');
      await flush();
      expect(wrapper.text()).not.toContain(required);
      wrapper.destroy();
    });

    it.each(['[data-submit]', '[data-bar-action]'])('shows the required error from %s without adding the card', async action => {
      const wrapper = await revealBuyerEmail();
      await wrapper.find(action).trigger('click');
      await flush();
      await flush();
      expect(wrapper.text()).toContain(required);
      expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
      await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
      await wrapper.find(action).trigger('click');
      await flush();
      const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
      expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_recipient_email).toBe('buyer@example.com');
      wrapper.destroy();
    });
  });

  it('does not validate the inactive email field', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('not-an-email');
    await chooseDelivery(wrapper, 'self');
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    wrapper.destroy();
  });

  it('does not send a recipient schedule to the buyer and restores it for the recipient', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await chooseRadio(wrapper, 'delivery', 'date');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('input[type=date]').setValue('2099-01-02');
    await chooseDelivery(wrapper, 'self');
    expect(wrapper.find('input[type=date]').exists()).toBe(false);
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const options = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem')[1].productToAdd
      .product_option.extension_attributes.am_giftcard_options;
    expect(options).not.toHaveProperty('is_date_delivery');
    expect(options).not.toHaveProperty('am_giftcard_date_delivery');
    expect(options).not.toHaveProperty('am_giftcard_date_delivery_timezone');
    await chooseDelivery(wrapper, 'direct');
    expect((wrapper.find('input[type=date]').element as HTMLInputElement).value).toBe('2099-01-02');
    wrapper.destroy();
  });

  it('submits the chosen delivery date and clears scheduling when switched to now', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await chooseRadio(wrapper, 'delivery', 'date');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('input[type=date]').setValue('2099-01-02');
    expect(wrapper.find('.constructor-delivery').text()).not.toMatch(/Arrives|PDF/);
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const options = () => mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem').map(call =>
      call[1].productToAdd.product_option.extension_attributes.am_giftcard_options);
    expect(options()[0]).toMatchObject({ is_date_delivery: 1, am_giftcard_date_delivery: '2099-01-02', am_giftcard_date_delivery_timezone: 'America/New_York' });
    await chooseRadio(wrapper, 'delivery', 'now');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(options()[1]).not.toHaveProperty('am_giftcard_date_delivery');
    expect(options()[1]).not.toHaveProperty('am_giftcard_date_delivery_timezone');
    expect(options()[1]).not.toHaveProperty('is_date_delivery');
    wrapper.destroy();
  });

  it('blocks a missing or past delivery date', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await chooseRadio(wrapper, 'delivery', 'date');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('input[type=date]').setValue('2020-01-01');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.find('.constructor-delivery .sf-input__error-message div').text()).toContain('Choose a valid date');
    expect(wrapper.find('input[type=date]').attributes('aria-invalid')).toBe('true');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await selectValue(wrapper, 'constructor-timezone', 'Asia/Kolkata');
    expect(wrapper.find('.constructor-delivery .sf-input__error-message div').exists()).toBe(false);
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.find('.constructor-delivery .sf-input__error-message div').text()).toContain('Choose a valid date');
    await wrapper.find('input[type=date]').setValue('2099-01-02');
    expect(wrapper.find('.constructor-delivery .sf-input__error-message div').exists()).toBe(false);
    wrapper.destroy();
  });

  it('uses one handler for the bar and the form action and scrolls to the first invalid field', async () => {
    const wrapper = await renderProductPage(profile);
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await pressBar(wrapper);
    expect((wrapper.vm as any).step).toBe(3);
    await wrapper.find('[data-bar-action]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(scroll).toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('updates preview placeholders across the steps without submitting placeholder text', async () => {
    const design = { ...mockProducts.am_gift_card.gift_card_images_data[0],
      elements: ['to', 'message', 'from', 'balance'].map(name => ({ name, pos_x: 0, pos_y: 0, width: 100, height: 50 })) };
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, gift_card_images_data: [design] }
    };
    const wrapper = await renderPage(profile);
    const preview = () => wrapper.find('.constructor-preview').text();
    expect(preview()).toContain('Recipient name');
    expect(preview()).toContain('Your message');
    expect(preview()).toContain('Sender name');
    await fillNames(wrapper);
    expect(preview()).toContain('Alex');
    expect(preview()).toContain('Sam');
    await wrapper.find('#constructor-message').setValue('Hello');
    expect(preview()).toContain('Hello');
    await wrapper.find('#constructor-message').setValue('');
    expect(preview()).toContain('Your message');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    await chooseRadio(wrapper, 'product', profile.productId);
    expect(preview()).toContain('Alex');
    await openDelivery(wrapper);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_message).toBe('');
    wrapper.destroy();
  });

  it('only offers Christmas before the final configured zone reaches delivery time', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2026-12-25T11:59:59Z'));
    const before = await renderProductPage(profile);
    await openDelivery(before);
    expect(before.find('input[name=delivery][value=christmas]').exists()).toBe(true);
    before.destroy();
    jest.setSystemTime(new Date('2026-12-25T12:00:00Z'));
    const after = await renderProductPage(profile);
    await openDelivery(after);
    expect(after.find('input[name=delivery][value=christmas]').exists()).toBe(false);
    expect(after.find('input[name=delivery][value=date]').exists()).toBe(true);
    after.destroy();
    jest.useRealTimers();
  });

  it.each(['[data-submit]', '[data-bar-action]'])('blocks a stale Christmas selection from %s and reveals the error', async action => {
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2026-12-24T12:00:00Z'));
    const wrapper = await renderProductPage(profile);
    try {
      await openDelivery(wrapper);
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await chooseRadio(wrapper, 'delivery', 'christmas');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      jest.setSystemTime(new Date('2027-10-25T12:00:00Z'));
      (HTMLElement.prototype.scrollIntoView as jest.Mock).mockClear();
      await wrapper.find(action).trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      await Vue.nextTick();
      expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
      expect(wrapper.find('.constructor-delivery [role=alert]').text()).toContain('Christmas delivery is no longer available');
      expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
      expect(wrapper.find('.constructor-preview-panel').text()).toContain('For Alex');
      expect((wrapper.find('input[name=delivery][value=christmas]').element as HTMLInputElement).checked).toBe(true);
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });

  it('uses the open Christmas window year for both the label and payload', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2026-12-24T12:00:00Z'));
    const wrapper = await renderProductPage(profile);
    try {
      await openDelivery(wrapper);
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await chooseRadio(wrapper, 'delivery', 'christmas');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      expect(wrapper.find('.constructor-delivery').text()).toContain('Christmas morning (Dec 25, 7am)');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
      expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_date_delivery).toBe('2026-12-25');
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });

  it('keeps date delivery available outside the Christmas window', async () => {
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({ ...mockSettings, deliveryTime: '13:30' });
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2027-01-02T12:00:00Z'));
    const wrapper = await renderProductPage(profile);
    try {
      await openDelivery(wrapper);
      expect(wrapper.find('input[name=delivery][value=christmas]').exists()).toBe(false);
      expect(wrapper.find('.constructor-delivery').text()).toContain('Pick a date (sends at 1:30pm)');
      expect((wrapper.find('input[name=delivery][value=now]').element as HTMLInputElement).checked).toBe(true);
      await chooseRadio(wrapper, 'delivery', 'date');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      await wrapper.find('input[type=date]').setValue('2027-12-25');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
      expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_date_delivery).toBe('2027-12-25');
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });

  it('uses the settings labels and configured hour, and retains the zone when toggling delivery', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    expect((wrapper.find('input[name="delivery"][value="now"]').element as HTMLInputElement).checked).toBe(true);
    expect(selectField(wrapper, 'constructor-timezone')).toBeUndefined();
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(
      selectField(wrapper, 'constructor-timezone')
        ?.findAllComponents({ name: 'SfSelectOption' })
        .wrappers
        .map(option => [option.props('value'), option.text()])
    ).toEqual(mockSettings.timezones.map(zone => [zone.value, zone.label]));
    const delivery = wrapper.find('.constructor-delivery');
    expect(delivery.findAll('._option ._name').wrappers.map(name => name.text())).toEqual([
      'Right after checkout', 'Christmas morning (Dec 25, 7am)', 'Pick a date (sends at 7am)'
    ]);
    expect(delivery.text()).toContain('When should Alex get it?');
    expect(delivery.text()).toContain('Alex\'s time zone');
    expect(delivery.text()).toContain('We’ll use it for Christmas morning and scheduled dates. Change it if Alex lives somewhere else.');
    expect(delivery.text()).not.toMatch(/Arrives in minutes|printable PDF|first thing/);
    expect((wrapper.find('input[name="delivery"][value="christmas"]').element as HTMLInputElement).checked).toBe(true);
    await selectValue(wrapper, 'constructor-timezone', 'Asia/Kolkata');
    await chooseRadio(wrapper, 'delivery', 'now');
    expect(!!selectField(wrapper, 'constructor-timezone')).toBe(false);
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(selectField(wrapper, 'constructor-timezone')?.props('selected')).toBe('Asia/Kolkata');
    wrapper.destroy();
  });

  it('shows readable cities while keeping the original scheduling identifiers', async () => {
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      ...mockSettings,
      timezones: [
        { value: 'America/New_York', label: 'Eastern Standard Time (America/New_York)' },
        { value: 'America/Argentina/Buenos_Aires', label: 'Argentina Standard Time (America/Argentina/Buenos_Aires)' },
        { value: 'UTC', label: 'Coordinated Universal Time (UTC)' }
      ]
    });
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await chooseRadio(wrapper, 'delivery', 'date');
    const options = selectField(wrapper, 'constructor-timezone')?.findAllComponents({ name: 'SfSelectOption' }).wrappers || [];
    expect(options.map(option => [option.props('value'), option.text()])).toEqual([
      ['America/New_York', 'Eastern Time (New York)'],
      ['America/Argentina/Buenos_Aires', 'Argentina Time (Buenos Aires)'],
      ['UTC', 'Coordinated Universal Time (UTC)']
    ]);
    wrapper.destroy();
  });

  it('keeps custom time zone labels and labels the mobile actions', async () => {
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      ...mockSettings,
      timezones: [...mockSettings.timezones.filter(zone => zone.value !== browserZone), { value: browserZone, label: 'Browser time' }]
    });
    const wrapper = await renderProductPage(profile);
    expect(wrapper.find('._bar').text()).toContain('Gift card value');
    expect(wrapper.find('._bar').text()).toContain('$155.00');
    expect(wrapper.find('._bar-action .mobile-only').text()).toBe('Next');
    expect(wrapper.find('._bar-action .desktop-only').text()).toBe('Next: Delivery');
    await openDelivery(wrapper);
    expect(wrapper.find('._bar-action .mobile-only').text()).toBe('Add to Cart');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    const options = selectField(wrapper, 'constructor-timezone')?.findAllComponents({ name: 'SfSelectOption' }).wrappers || [];
    expect(options.map(option => option.text())).toEqual(['India time', 'Eastern time', 'Browser time']);
    wrapper.destroy();
  });

  it('leaves an unmatched browser zone empty and requires a zone only for Christmas Morning', async () => {
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      ...mockSettings,
      timezones: mockSettings.timezones.filter(zone => zone.value !== browserZone)
    });
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await chooseRadio(wrapper, 'delivery', 'christmas');
    const zone = selectField(wrapper, 'constructor-timezone');
    expect(zone?.props('selected')).toBe('');
    expect(zone?.props('label')).toBe('Select their time zone');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(zone?.find('[role=combobox]').attributes('aria-invalid')).toBe('true');
    expect(zone?.text()).toContain('The Recipient time zone field is required');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await chooseRadio(wrapper, 'delivery', 'now');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    wrapper.destroy();
  });

  it('omits unsupported browser zones without blocking rates or session initialization', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      deliveryTime: '07:00', timezones: [
        { value: 'Unsupported/Browser', label: 'Unsupported' },
        { value: 'America/New_York', label: 'Eastern time' }
      ]
    });
    const wrapper = await renderPage(profile);
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(profile.config.products.length);
    expect((wrapper.vm as any).constructorTimezoneOptions).toEqual([{ value: 'America/New_York', label: 'Eastern time' }]);
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Sam');
    expect(mockEvents['user-after-logout']).toBeDefined();
    wrapper.destroy();
  });

  it.each([undefined, { deliveryTime: '07:00', timezones: [] }, { deliveryTime: '27:00', timezones: mockSettings.timezones },
    { deliveryTime: '07:00', timezones: [{ value: 'Unsupported/Browser', label: 'Unsupported' }] }])(
    'offers only immediate delivery without zones (%j)',
    async setting => {
      mockGetters['backend-settings/getSettingByCompositeKey'] = () => setting;
      const wrapper = await renderProductPage(profile);
      await openDelivery(wrapper);
      expect(wrapper.findAll('input[name="delivery"]')).toHaveLength(1);
      expect((wrapper.find('input[name="delivery"]').element as HTMLInputElement).checked).toBe(true);
      expect(wrapper.text()).not.toContain('Christmas Morning');
      expect(!!selectField(wrapper, 'constructor-timezone')).toBe(false);
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      const options = mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')[0][1].productToAdd
        .product_option.extension_attributes.am_giftcard_options;
      expect(options).not.toHaveProperty('is_date_delivery');
      expect(options).not.toHaveProperty('am_giftcard_date_delivery');
      expect(options).not.toHaveProperty('am_giftcard_date_delivery_timezone');
      wrapper.destroy();
    }
  );

  it('keeps the selected time zone when the shipping country changes', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    await chooseRadio(wrapper, 'delivery', 'christmas');
    await selectValue(wrapper, 'constructor-timezone', 'Asia/Kolkata');
    await wrapper.find('[data-edit]').trigger('click');
    await selectValue(wrapper, 'constructor-country', 'CA');
    await openDelivery(wrapper);
    expect(selectField(wrapper, 'constructor-timezone')?.props('selected')).toBe('Asia/Kolkata');
    wrapper.destroy();
  });

  describe('scheduling availability', () => {
    it('offers scheduling copy when delivery settings allow it', async () => {
      const wrapper = await renderProductPage(profile);
      expect(wrapper.find('.constructor-summary ._reassurance').text()).toBe('Arrives by email in minutes — or on the date you choose.');
      await pressBar(wrapper);
      expect(wrapper.text()).toContain('Send it now or schedule a surprise.');
      wrapper.destroy();
    });

    it('offers only immediate delivery wording when no time zone is available', async () => {
      mockGetters['backend-settings/getSettingByCompositeKey'] = () => undefined;
      const wrapper = await renderProductPage(profile);
      expect(wrapper.find('.constructor-summary ._reassurance').text()).toBe('Arrives by email in minutes.');
      await pressBar(wrapper);
      await chooseRadio(wrapper, 'constructor-route', 'direct');
      expect(wrapper.text()).not.toMatch(/schedule a surprise/i);
      expect(wrapper.text()).toContain('Send it right after checkout.');
      wrapper.destroy();
    });
  });
});
