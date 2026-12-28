import {
  chooseDelivery,
  chooseRadio,
  flush,
  fillNames,
  profileCases,
  pressBar,
  renderProductPage,
  renderPage,
  resetPageState
} from './constructor-fixtures';
import Vue from 'vue';

type Page = Awaited<ReturnType<typeof renderPage>>;

// The ticket mockup's guide, word for word, except for the introduction and the PNG file in the first photo-print step.
const guideText = [
  'How to print your card',
  'Choose “Email it to me” at delivery. After checkout, we’ll email you links to a personalized PDF and a high-resolution 4 × 6 PNG to print at home or at a photo shop.',
  'Print at home',
  'Open the PDF from your email. Print on US Letter paper at Actual size (100%), then cut along the trim marks. The gift code is already on the card.',
  'Order a 4 × 6 photo print',
  'Download the high-resolution 4 × 6 PNG from your email. The code is left blank so the shop won’t see it.',
  'Upload it to a photo shop’s website. Choose a 4 × 6 print and check that the preview shows the whole card.',
  'Choose a pickup location. Confirm the price and pickup time before you pay the shop. Printing costs extra.',
  'After pickup, write the code from your email on the blank line before you give the card.',
  'A single 4 × 6 print typically costs less than $1 in the US. Some shops offer same-day pickup. Prices, timing and artwork policies vary by location.',
  'Find a photo shop near you on Google Maps',
  'CVS Photo near me ↗ Walgreens Photo near me ↗',
  'Check with the store to confirm it offers photo printing and pickup.',
  'Order a 4 × 6 photo print online',
  'CVS Photo ↗ Walgreens Photo ↗',
  'Close ✕'
].join(' ');
const hrefs = [
  'https://www.google.com/maps/search/?api=1&query=CVS+Photo+near+me',
  'https://www.google.com/maps/search/?api=1&query=Walgreens+Photo+near+me',
  'https://www.cvs.com/photo/photo-prints-prodid-7201007?skuId=455392',
  'https://photo.walgreens.com/store/prints-and-enlargements-details'
];

describe.each(profileCases)('Gift card constructor page: printing guide: %s', (_name, profile) => {
  beforeEach(resetPageState);

  const link = (wrapper: Page) => {
    const links = wrapper.findAll('[data-print-guide]');
    expect(links).toHaveLength(1);
    return links.at(0);
  };
  const guide = (wrapper: Page) => wrapper.find('.constructor-print-guide');
  const check = async (wrapper: Page) => {
    await link(wrapper).trigger('click');
    expect(guide(wrapper).text().replace(/↗(?=\S)/g, '↗ ').replace(/\s+/g, ' ')).toBe(guideText);
    expect(guide(wrapper).findAll('a').wrappers.map(anchor => anchor.attributes('href'))).toEqual(hrefs);
    for (const anchor of guide(wrapper).findAll('a').wrappers) {
      expect(anchor.attributes()).toMatchObject({ target: '_blank', rel: 'noopener noreferrer' });
    }
    expect(guide(wrapper).text()).not.toMatch(/JPG|JPEG/i);
    guide(wrapper).findComponent({ name: 'SfModal' }).vm.$emit('close');
    await Vue.nextTick();
    expect(guide(wrapper).exists()).toBe(false);
  };

  it('shows the same complete guide from Personalize, Amount and buyer delivery and keeps the form state', async () => {
    const wrapper = await renderPage(profile);
    await fillNames(wrapper);
    await wrapper.find('#constructor-message').setValue('Merry Christmas');
    await check(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    await check(wrapper);
    await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
    await pressBar(wrapper);
    expect(link(wrapper).element.closest('.constructor-fields')).not.toBeNull();
    await check(wrapper);
    await wrapper.find('[data-edit-card]').trigger('click');
    await flush();
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('Merry Christmas');
    wrapper.destroy();
  });

  it('offers no guide link for recipient delivery and restores one below Your email on switching back', async () => {
    const wrapper = await renderPage(profile);
    await fillNames(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
    await pressBar(wrapper);
    await chooseDelivery(wrapper, 'direct');
    expect(wrapper.findAll('[data-print-guide]')).toHaveLength(0);
    await chooseRadio(wrapper, 'delivery', 'date');
    expect(wrapper.findAll('[data-print-guide]')).toHaveLength(0);
    await chooseDelivery(wrapper, 'self');
    expect(link(wrapper).element.closest('.constructor-fields')).not.toBeNull();
    await chooseDelivery(wrapper, 'direct');
    await wrapper.find('[data-edit-card]').trigger('click');
    await flush();
    await check(wrapper);
    await wrapper.find('[data-next]').trigger('click');
    await flush();
    expect(wrapper.find('#constructor-email').exists()).toBe(true);
    expect(wrapper.findAll('[data-print-guide]')).toHaveLength(0);
    wrapper.destroy();
  });

  it('returns focus to the link that opened the guide when it closes', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const wrapper = await renderPage(profile, host);
    const opener = link(wrapper).element as HTMLElement;
    opener.focus();
    await link(wrapper).trigger('click');
    guide(wrapper).findComponent({ name: 'SfModal' }).vm.$emit('close');
    await Vue.nextTick();
    await Vue.nextTick();
    expect(document.activeElement).toBe(opener);
    wrapper.destroy();
    host.remove();
  });

  it('closes from its own button', async () => {
    const wrapper = await renderProductPage(profile);
    await pressBar(wrapper);
    await link(wrapper).trigger('click');
    await guide(wrapper).find('._close').trigger('click');
    expect(guide(wrapper).exists()).toBe(false);
    wrapper.destroy();
  });
});
