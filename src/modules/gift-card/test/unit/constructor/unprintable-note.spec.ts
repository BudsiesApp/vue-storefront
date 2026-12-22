import {
  mockDispatch,
  mockGetters,
  mockProducts,
  renderProductPage,
  resetPageState,
  profileCases,
  StoreProfile
} from './constructor-fixtures';
import { CARD_FORMAT } from 'src/modules/gift-card/helpers/card-text-fit';

jest.mock('../../../helpers/card-glyphs', () => ({
  ...jest.requireActual('../../../helpers/card-glyphs'),
  loadCardFonts: () => new Promise<void>(() => {}),
  measureCardGlyph: () => 500
}));

const note = "Some characters can't be printed on the card and will show as boxes.";
const fields = ['recipient', 'message', 'sender'];

const petsiesElements = [
  ['to', 'PlayfairDisplaySemiBold'],
  ['message', 'MontserratRegular'],
  ['from', 'LaBelleAuroreRegular']
].map(([name, font_family]) => ({ name, font_family, pos_x: 0, pos_y: 0, width: 100, height: 50 }));

function useCard (cardFormat?: string, elements?: any[]) {
  mockGetters['product/getProductBySkuDictionary'] = {
    ...mockProducts,
    am_gift_card: {
      ...mockProducts.am_gift_card,
      gift_card_images_data: mockProducts.am_gift_card.gift_card_images_data.map((image: any) => ({
        ...image, card_format: cardFormat, ...(elements && { elements })
      }))
    }
  };
}

async function openFields (profile: StoreProfile) {
  const wrapper = await renderProductPage(profile);
  await wrapper.find('[data-next]').trigger('click');
  return wrapper;
}

const notes = (wrapper: any) => fields.filter(field => wrapper.find(`#constructor-${field}-unprintable`).exists());

describe.each(profileCases)('Gift card constructor page: unprintable-character note: %s', (_name, profile) => {
  beforeEach(() => {
    resetPageState();
    useCard(CARD_FORMAT);
  });

  it('shows the note beneath each field with characters that print as boxes, and removes only the corrected one', async () => {
    const wrapper = await openFields(profile);
    expect(notes(wrapper)).toEqual([]);
    // 🫪 is newer than the emoji set; 🎅 is in it.
    await wrapper.find('#constructor-recipient').setValue('Alex 🫪');
    await wrapper.find('#constructor-message').setValue('Merry Christmas 你好');
    await wrapper.find('#constructor-sender').setValue('Sam 🎅');
    expect(notes(wrapper)).toEqual(['recipient', 'message']);
    expect(wrapper.find('#constructor-recipient-unprintable').text()).toBe(note);
    expect(wrapper.find('#constructor-message').attributes('aria-describedby')).toBe('constructor-message-unprintable');
    await wrapper.find('#constructor-sender').setValue('Sam \uE000');
    expect(notes(wrapper)).toEqual(fields);
    await wrapper.find('._heading button._back').trigger('click');
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    expect(notes(wrapper)).toEqual(fields);
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(notes(wrapper)).toEqual(['message', 'sender']);
    await wrapper.find('#constructor-sender').setValue('');
    expect(notes(wrapper)).toEqual(['message']);
    expect(wrapper.find('#constructor-message').attributes('aria-describedby')).toBe('constructor-message-unprintable');
    await wrapper.find('#constructor-message').setValue('Merry Christmas');
    expect(notes(wrapper)).toEqual([]);
    expect(wrapper.find('#constructor-message').attributes('aria-describedby')).toBeUndefined();
    wrapper.destroy();
  });

  it('shows no note for text the card fonts print', async () => {
    const wrapper = await openFields(profile);
    await wrapper.find('#constructor-recipient').setValue('José Ñúñez-O\'Brien');
    await wrapper.find('#constructor-message').setValue('Merry Christmas — “love” you!\n\n€100 & more… ÆØÅ ß');
    await wrapper.find('#constructor-sender').setValue('Grandma & Grandpa');
    expect(notes(wrapper)).toEqual([]);
    wrapper.destroy();
  });

  it('shows no note for emoji, bare symbols and ignored joiners, however the device draws them', async () => {
    const wrapper = await openFields(profile);
    await wrapper.find('#constructor-recipient').setValue('Alex 🎅 © ™');
    await wrapper.find('#constructor-message').setValue('🎄 😊 👍🏽 🇺🇸 ❤ ❤️ ↔ ▶ 🏳‍🌈 1⃣ A\uFE0F\u200D');
    await wrapper.find('#constructor-sender').setValue('Sam 👨‍👩‍👧 ©️ ↔️');
    expect(notes(wrapper)).toEqual([]);
    wrapper.destroy();
  });

  it('judges each field by the font its design uses', async () => {
    useCard(CARD_FORMAT, petsiesElements);
    const wrapper = await openFields(profile);
    // Cyrillic: Playfair Display and Montserrat have it, La Belle Aurore does not.
    await wrapper.find('#constructor-recipient').setValue('Привет');
    await wrapper.find('#constructor-message').setValue('Привет');
    await wrapper.find('#constructor-sender').setValue('Привет');
    expect(notes(wrapper)).toEqual(['sender']);
    // U+01FD: Montserrat has it, Playfair Display does not.
    await wrapper.find('#constructor-recipient').setValue('ǽ');
    await wrapper.find('#constructor-message').setValue('ǽ');
    await wrapper.find('#constructor-sender').setValue('Sam');
    expect(notes(wrapper)).toEqual(['recipient']);
    // ↔ and ▶ become emoji where the face lacks them; none of them is a box.
    await wrapper.find('#constructor-recipient').setValue('↔ ▶ 🎄');
    await wrapper.find('#constructor-message').setValue('↔ ▶ 🎄');
    await wrapper.find('#constructor-sender').setValue('↔ ▶ 🎄');
    expect(notes(wrapper)).toEqual([]);
    wrapper.destroy();
  });

  it('shows no note for a card without the card format', async () => {
    useCard(undefined);
    const wrapper = await openFields(profile);
    await wrapper.find('#constructor-recipient').setValue('Alex 🫪');
    await wrapper.find('#constructor-message').setValue('你好');
    expect(notes(wrapper)).toEqual([]);
    wrapper.destroy();
  });

  it.each(['[data-submit]', '._mobile-bar button'])('adds the card from %s with the text exactly as typed', async action => {
    const wrapper = await openFields(profile);
    const recipient = 'Alex 🫪';
    const sender = 'Sam 🫪 ❤️';
    const message = 'Merry Christmas! 🎄 你好\nLove';
    await wrapper.find('#constructor-recipient').setValue(recipient);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue(sender);
    await wrapper.find('#constructor-message').setValue(message);
    expect(notes(wrapper)).toEqual(fields);
    expect(wrapper.find('[data-submit]').attributes('disabled')).toBeUndefined();
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe(recipient);
    await wrapper.find(action).trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const adds = mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem');
    expect(adds).toHaveLength(1);
    expect(adds[0][1].productToAdd.product_option.extension_attributes.am_giftcard_options).toMatchObject({
      am_giftcard_recipient_name: recipient,
      am_giftcard_sender_name: sender,
      am_giftcard_message: message
    });
    wrapper.destroy();
  });
});
