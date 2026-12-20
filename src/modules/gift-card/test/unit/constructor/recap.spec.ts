import {
  selectValue,
  chooseRadio,
  renderProductPage,
  resetPageState,
  profileCases
} from './constructor-fixtures';

/** Storefront-specific wording; the steps are the same. */
const brand = {
  petsies: {
    recapLabel: 'Calculated for:',
    firstTitle: '1 Forevers 10" · no upgrades',
    anonymousBalance: 'They can spend the full amount on anything at mypetsies.com.',
    namedBalance: 'Alex can spend the full amount on anything at mypetsies.com.',
    placeholder: "Merry Christmas, sweetie! Can't wait to see which photo you pick. Love you!",
    upgradedTitle: '2 Forevers 10" · Sneak Peek + Design Guarantee',
    otherTitle: '2 Huggables · Sneak Peek'
  },
  budsies: {
    recapLabel: 'Your gift:',
    firstTitle: '1 Budsie · no upgrades',
    anonymousBalance: 'They get the full balance',
    namedBalance: 'Alex gets the full balance',
    placeholder: "Merry Christmas, sweetie! Can't wait to see what you draw. Love you!",
    upgradedTitle: '2 Budsies · popular upgrades',
    otherTitle: '2 Selfies · popular upgrades'
  }
};

describe.each(profileCases)('Gift card constructor page: recap and recipient copy: %s', (name, profile) => {
  const expected = brand[name];

  beforeEach(resetPageState);

  it('updates the recap, recipient copy and placeholders while retaining choices', async () => {
    const wrapper = await renderProductPage(profile);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Personalize & send');
    expect(wrapper.find('._heading ._step.-done').exists()).toBe(true);
    const mini = () => wrapper.find('.constructor-mini-summary');
    const placeholder = () => wrapper.find('#constructor-message').attributes('placeholder');
    expect(mini().find('._recap strong').text()).toBe(expected.recapLabel);
    expect(mini().find('._title').text()).toBe(expected.firstTitle);
    expect(mini().find('._value-amount').text()).toBe('$155.00');
    expect(mini().find('._balance').text()).toContain(expected.anonymousBalance);
    expect(placeholder()).toBe(expected.placeholder);
    expect(wrapper.find('.constructor-delivery').text()).toContain('When should they get it?');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(mini().find('._balance').text()).toContain(expected.namedBalance);
    expect(wrapper.find('.constructor-delivery').text()).toContain('When should Alex get it?');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(wrapper.find('.constructor-delivery').text()).toContain("Alex's time zone");
    expect(wrapper.find('._heading button._back').exists()).toBe(true);
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().find('._title').text()).toBe(expected.upgradedTitle);
    expect((wrapper.find('input[name=delivery][value=christmas]').element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'product', profile.otherProduct.id);
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().find('._title').text()).toBe(expected.otherTitle);
    wrapper.destroy();
  });
});
