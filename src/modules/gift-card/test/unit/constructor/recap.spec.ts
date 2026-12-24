import {
  selectValue,
  chooseRadio,
  renderPage,
  renderProductPage,
  flush,
  pressBar,
  resetPageState,
  profileCases,
  openDelivery
} from './constructor-fixtures';

/** Storefront-specific wording; the steps are the same. */
const brand = {
  petsies: {
    recapLabel: 'Calculated for:',
    firstTitle: '1 Forevers 10" · no upgrades',
    namedBalance: 'Alex can spend the full amount on anything at mypetsies.com.',
    placeholder: "Merry Christmas, sweetie! Can't wait to see which photo you pick. Love you!",
    upgradedTitle: '2 Forevers 10" · Sneak Peek + Design Guarantee',
    otherTitle: '2 Huggables · Sneak Peek'
  },
  budsies: {
    recapLabel: 'Your gift:',
    firstTitle: '1 Budsie · no upgrades',
    namedBalance: 'Alex can spend the full amount on anything at budsies.com.',
    placeholder: "Merry Christmas, sweetie! Can't wait to see what you draw. Love you!",
    upgradedTitle: '2 Budsies · Popular upgrades: Faux Fur Fabrics · Sneak Peek + Design Guarantee',
    otherTitle: '2 Selfies · Popular upgrades: Sneak Peek · Voice Recorder + Sewn-in Pouch'
  }
};

describe.each(profileCases)('Gift card constructor page: recap and recipient copy: %s', (name, profile) => {
  const expected = brand[name];

  beforeEach(resetPageState);

  it('updates the recap, recipient copy and placeholders while retaining choices', async () => {
    const wrapper = await renderProductPage(profile);
    await openDelivery(wrapper);
    expect(wrapper.find('._heading').text()).toContain('Delivery');
    expect(wrapper.find('._heading ._step.-done').exists()).toBe(true);
    const mini = () => wrapper.find('.constructor-mini-summary');
    expect(mini().find('._recap strong').text()).toBe(expected.recapLabel);
    expect(mini().find('._plain, ._estimate-copy b').text()).toBe(expected.firstTitle);
    expect(mini().find('._value-amount').text()).toBe('$155.00');
    expect(mini().find('._balance').text()).toContain(expected.namedBalance);
    expect(wrapper.find('.constructor-delivery').text()).toContain('When should Alex get it?');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(wrapper.find('.constructor-delivery').text()).toContain("Alex's time zone");
    expect(wrapper.find('._heading button._back').exists()).toBe(true);
    await wrapper.find('[data-edit-card]').trigger('click');
    await flush();
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toBe(expected.placeholder);
    await wrapper.find('#constructor-recipient').setValue('');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect((wrapper.vm as any).step).toBe(1);
    await wrapper.find('#constructor-recipient').setValue('Maya');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect((wrapper.vm as any).step).toBe(3);
    expect(mini().find('._balance').text()).toContain(expected.namedBalance.replace('Alex', 'Maya'));
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await pressBar(wrapper);
    expect(mini().find('._estimate-copy b').text()).toBe(expected.upgradedTitle);
    expect((wrapper.find('input[name=delivery][value=christmas]').element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'product', profile.otherProduct.id);
    await pressBar(wrapper);
    expect(mini().find('._estimate-copy b').text()).toBe(expected.otherTitle);
    wrapper.destroy();
  });

  it('asks who should get the gift card email and names the recipient in the options', async () => {
    const wrapper = await renderPage(profile);
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    await chooseRadio(wrapper, 'product', profile.productId);
    await pressBar(wrapper);
    expect(wrapper.find('.constructor-mini-summary ._balance').text()).toContain(expected.namedBalance);
    expect(wrapper.find('.constructor-fields').text()).toContain('Who should get the gift card email?');
    expect(wrapper.find('.constructor-fields').text()).toContain('Email it to Alex');
    wrapper.destroy();
  });
});
