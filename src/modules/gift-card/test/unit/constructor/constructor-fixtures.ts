import { mount } from '@vue/test-utils';
import Vue from 'vue';
import { extend } from 'vee-validate';
import { required, email } from 'vee-validate/dist/rules';
import ConstructorPage from '../../../components/constructor/ConstructorPage.vue';
import { ConstructorConfig } from '../../../helpers/constructor-config';
import { petsiesConstructorConfig } from '../../../helpers/petsies-constructor-config';
import { budsiesConstructorConfig } from '../../../helpers/budsies-constructor-config';

export const mockPush = jest.fn().mockResolvedValue(undefined);
export const mockRoute: { hash: string } = { hash: '' };
// The cart returns the saved item of a confirmed add
export const resolveDispatch = async (name: string) => name === 'cart/addItem' ? { clientNotifications: [], savedItem: {} } : {};
export const mockDispatch = jest.fn(resolveDispatch);
export const mockCommit = jest.fn();
export const mockEvents: Record<string, Function> = {};
export const mockProduct = (id: number, sku: string, regular: number, special: number | null = null) => ({
  id,
  sku,
  regular_price: regular,
  price_incl_tax: special ?? regular,
  special_price: special
});
const mockValues = (skus: string[]) => [
  {
    isEnabled: true,
    optionData: {
      values: skus.map(sku => ({
        sku,
        name: sku,
        description: '<p>description</p>',
        thumbnailUrl: '/image.png',
        price: 89,
        isEnabled: true
      }))
    }
  }
];
export const mockProducts: any = {
  ForeversDog_bundle: {
    ...mockProduct(1, 'ForeversDog_bundle', 199),
    image: '/forevers.png',
    customizations: mockValues(['sneak_peek', 'toe_beans', 'weighted_plushies', 'memory_pocket', 'heartbeat_insert'])
  },
  simpleForeversDog_small: mockProduct(11, 'simpleForeversDog_small', 169, 139),
  simpleForeversDog_medium: mockProduct(12, 'simpleForeversDog_medium', 249),
  simpleForeversDog_large: mockProduct(13, 'simpleForeversDog_large', 369),
  golfHeadCoversDog_bundle: {
    ...mockProduct(2, 'golfHeadCoversDog_bundle', 79),
    customizations: mockValues(['golf_cover_sneak_peek'])
  },
  simpleGolfHeadCoversDog: mockProduct(14, 'simpleGolfHeadCoversDog', 79),
  petsiesHuggables_bundle: {
    ...mockProduct(3, 'petsiesHuggables_bundle', 179),
    customizations: mockValues(['sneak_peek_huggables', 'weighted_plushies', 'heartbeat_insert'])
  },
  simplePetsiesHuggables: mockProduct(15, 'simplePetsiesHuggables', 159.95, 129.95),
  customPajamas_bundle: mockProduct(4, 'customPajamas_bundle', 20),
  pajamas_short_set: mockProduct(16, 'pajamas_short_set', 74, 59),
  customPillow_bundle: mockProduct(5, 'customPillow_bundle', 20),
  simplePillow_large: mockProduct(17, 'simplePillow_large', 69),
  petsiesCustomCutOutBlankets_bundle: mockProduct(6, 'petsiesCustomCutOutBlankets_bundle', 20),
  petsies_blankets_woven_size_50x60: mockProduct(18, 'petsies_blankets_woven_size_50x60', 89),
  sneak_peek: mockProduct(40, 'sneak_peek', 69),
  toe_beans: mockProduct(43, 'toe_beans', 10),
  weighted_plushies: mockProduct(44, 'weighted_plushies', 25),
  memory_pocket: mockProduct(45, 'memory_pocket', 20, 15),
  heartbeat_insert: mockProduct(46, 'heartbeat_insert', 13),
  golf_cover_sneak_peek: mockProduct(41, 'golf_cover_sneak_peek', 49),
  sneak_peek_huggables: mockProduct(42, 'sneak_peek_huggables', 17),
  CustomBudsie1_bundle: {
    ...mockProduct(61, 'CustomBudsie1_bundle', 169, 139),
    turnaround_time: 50,
    customizations: mockValues(['faux_furs', 'sneak_peek'])
  },
  CustomSelfie_bundle: {
    ...mockProduct(62, 'CustomSelfie_bundle', 159.95, 129.95),
    turnaround_time: 70,
    customizations: mockValues(['sneak_peek', 'recordable_voice'])
  },
  specialtyCommission_bundle: mockProduct(63, 'specialtyCommission_bundle', 315, 299),
  faux_furs: mockProduct(64, 'faux_furs', 15),
  recordable_voice: mockProduct(65, 'recordable_voice', 17),
  am_gift_card: {
    id: 740,
    sku: 'am_gift_card',
    am_open_amount_max: 10,
    gift_card_images_data: [
      {
        id: 4,
        title: 'Card',
        image_path: '/card.png',
        width: 580,
        height: 259,
        elements: [{ name: 'balance', pos_x: 10, pos_y: 20, width: 100, height: 50 }]
      }
    ]
  }
};
export const mockGetters: any = Vue.observable({
  'product/getProductBySkuDictionary': mockProducts,
  'currency/getActiveCurrency': { symbol: '$' },
  'currency/getCurrencyExchangeRate': 1,
  'user/isLoggedIn': false,
  'persistedCustomerData/firstName': '',
  'persistedCustomerData/lastName': '',
  'persistedCustomerData/email': ''
});
export const mockSettings = {
  deliveryTime: '07:00',
  timezones: [
    { value: 'Asia/Kolkata', label: 'India time' },
    { value: 'America/New_York', label: 'Eastern time' }
  ]
};
export const mockStore = { getters: mockGetters, dispatch: mockDispatch, commit: mockCommit };
let translator = (key: string, vars: Record<string, string | number> = {}) =>
  key.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match));
/** Translates with the key itself, so shared tests need no theme translation file. */
export const mockI18n = { t: (key: string, vars: Record<string, string | number> = {}) => translator(key, vars) };
export function useTranslator (replacement: typeof translator) {
  translator = replacement;
}

jest.mock('@storefront-ui/vue', () => {
  const components: Record<string, any> = {
    SfHeading: {
      name: 'SfHeading',
      props: ['title', 'level'],
      render (h: any) {
        return h('div', [h(`h${this.level}`, { class: 'sf-heading__title' }, this.title)]);
      }
    },
    SfChevron: {
      name: 'SfChevron',
      render (h: any) {
        return h('span', { class: 'sf-chevron' });
      }
    },
    SfPrice: {
      name: 'SfPrice',
      props: ['regular', 'special'],
      template: '<div><del v-if="special">{{ regular }}</del>{{ special || regular }}</div>'
    },
    SfButton: {
      name: 'SfButton',
      props: ['disabled'],
      template: `<button :disabled="disabled" @click="$emit('click', $event)">
        <slot />
      </button>`
    },
    SfInput: {
      name: 'SfInput',
      inheritAttrs: false,
      props: ['value', 'name', 'valid', 'errorMessage', 'required', 'type'],
      template: `<div>
      <input
        v-bind="$attrs"
        :id="$attrs.id || name"
        :type="type"
        :name="name"
        :value="value"
        :required="required"
        :aria-invalid="!valid"
        :aria-describedby="valid ? $attrs['aria-describedby'] : (($attrs.id || name) + '-error-message')"
        @input="$emit('input', $event.target.value)"
        @blur="$emit('blur')"
      >
      <div :id="($attrs.id || name) + '-error-message'" class="sf-input__error-message" aria-live="polite">
        <div v-if="!valid">{{ errorMessage }}</div>
      </div>
    </div>`
    },
    SfSelect: {
      name: 'SfSelect',
      model: { prop: 'selected', event: 'change' },
      props: ['selected', 'valid', 'errorMessage', 'labelId', 'label', 'shouldLockScrollOnOpen'],
      provide () {
        return { select: this };
      },
      render (h: any) {
        const options = this.$slots.default || [];
        const selected = options.find((option: any) => option.componentOptions?.propsData?.value === this.selected);
        return h('div', [
          h(
            'div',
            {
              attrs: { role: 'combobox', 'aria-labelledby': this.labelId, 'aria-invalid': this.valid === false }
            },
            selected?.componentOptions?.children
          ),
          h('div', { class: 'sf-select__label' }, this.label),
          ...options,
          !this.valid ? h('span', this.errorMessage) : null
        ]);
      }
    },
    SfRadio: {
      name: 'SfRadio',
      model: { prop: 'selected', event: 'input' },
      props: ['selected', 'value', 'name'],
      template: `<label :class="{ 'sf-radio--is-active': selected === value }">
      <input
        type="radio"
        :name="name"
        :value="value"
        :checked="selected === value"
        @input="$emit('input', value)"
      >
      <slot name="label">{{ label }}</slot>
    </label>`
    },
    SfModal: {
      name: 'SfModal',
      props: ['visible'],
      render (h: any) {
        return this.visible ? h('div', { class: 'sf-modal' }, this.$slots.default) : null;
      }
    },
    SfCheckbox: {
      name: 'SfCheckbox',
      model: { prop: 'selected', event: 'change' },
      props: ['selected', 'name', 'label'],
      template: `<label>
      <input
        type="checkbox"
        :name="name"
        :checked="selected"
        @change="$emit('change', $event.target.checked)"
      >
      <slot name="label">{{ label }}</slot>
    </label>`
    }
  };
  for (const component of Object.values(components)) {
    if ('template' in component) {
      Object.assign(component, require('vue-template-compiler').compileToFunctions(component.template));
      delete (component as any).template;
    }
  }
  return components;
});
jest.mock('@storefront-ui/vue/src/utilities/mobile-observer', () => ({
  mapMobileObserver: () => ({ isMobile: () => false }),
  unMapMobileObserver: jest.fn()
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { warn: () => jest.fn() } }));

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => mockStore,
  useRouter: () => ({ push: mockPush }),
  useRoute: () => mockRoute,
  useI18n: () => ({
    t: (key: string, vars: any = {}) => mockI18n.t(key, vars)
  })
}));
jest.mock('vee-validate/dist/rules', () => ({
  required: { computesRequired: true, validate: (value: string) => ({ valid: !!String(value ?? '').trim(), required: true }) },
  email: { validate: (value: string) => /.+@.+\..+/.test(value) }
}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: {
    $emit: jest.fn(),
    $on: (name: string, fn: Function) => {
      mockEvents[name] = fn;
    },
    $off: (name: string) => {
      delete mockEvents[name];
    }
  }
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  getThumbnailPath: (path: string) => path,
  PriceHelper: {
    formatPrice: (value: number, symbol: string) => require('@vue-storefront/core/filters/price').price(value, {
      i18n: { defaultLocale: 'en-US', currencySign: '$', currencyDecimal: '', currencyGroup: '', fractionDigits: 2, priceFormat: '{sign}{amount}' }
    }, symbol)
  }
}));
jest.mock('@vue-storefront/core/helpers/price', () => ({
  getProductDefaultPrice: (p: any) => ({ regular: p.regular_price, special: p.special_price }),
  formatPrice: (n: number, symbol: string) => `${symbol}${n.toFixed(2)}`
}));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: (s: string) => s }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: (route: any) => route }));
jest.mock('src/modules/currency', () => ({
  GET_ACTIVE_CURRENCY: 'currency/getActiveCurrency',
  GET_CURRENCY_EXCHANGE_RATE: 'currency/getCurrencyExchangeRate'
}));
jest.mock('src/modules/persisted-customer-data', () => ({
  PERSISTED_CUSTOMER_EMAIL: 'persistedCustomerData/email',
  SET_PERSISTED_CUSTOMER_EMAIL: 'persistedCustomerData/setEmail',
  PERSISTED_CUSTOMER_FIRST_NAME: 'persistedCustomerData/firstName',
  PERSISTED_CUSTOMER_LAST_NAME: 'persistedCustomerData/lastName'
}));
jest.mock('uuid', () => ({ v1: () => 'base-image-id' }));
jest.mock('src/modules/shared', () => ({
  MimeTypeValue: { IMAGE_AVIF: 'image/avif', IMAGE_WEBP: 'image/webp' },
  ProductEvent: { PRODUCT_PAGE_SHOW: 'product-page-show' },
  emitPageRenderedEvent: jest.fn(),
  useMobileObserver: () => ({ isMobile: require('vue').computed(() => false) })
}));
jest.mock('src/modules/error-logging', () => ({ logAutocompleteOptionNotFound: jest.fn() }));
jest.mock('theme/helpers/use-product-form-layout', () => ({ LayoutType: {} }));

Vue.component('SfSelectOption', {
  name: 'SfSelectOption',
  inject: ['select'],
  props: { value: { type: String, default: '' } },
  ...require('vue-template-compiler').compileToFunctions(`<div role="option" :aria-selected="select.selected === value"
    @click="select.$emit('change', value)"><slot /></div>`)
});

extend('required', { ...required, message: 'The {_field_} field is required' });
extend('email', { ...email, message: 'Please, provide the correct email address' });
HTMLElement.prototype.scrollIntoView = jest.fn();
window.scrollTo = jest.fn();

(global as any).ResizeObserver = class {
  public observe () {}
  public disconnect () {}
};

(global as any).IntersectionObserver = class {
  public observe () {}
  public disconnect () {}
};

const destinationFields = ['constructor-country', 'constructor-state'];

export function destinationField (wrapper: ReturnType<typeof mount>, name: string) {
  return wrapper.findAllComponents({ name: 'MMultiselect' }).wrappers.find(field => field.vm.$attrs.name === name);
}

export function selectField (wrapper: ReturnType<typeof mount>, name: string) {
  if (destinationFields.includes(name)) {
    return destinationField(wrapper, name);
  }
  return wrapper.findAllComponents({ name: 'SfSelect' }).wrappers.find(field => field.attributes('name') === name);
}

export async function selectValue (wrapper: ReturnType<typeof mount>, name: string, value: string) {
  const field = selectField(wrapper, name);
  if (destinationFields.includes(name)) {
    const idField = field?.props('idField');
    const index = (field?.props('options') as any[]).findIndex(option => option[idField] === value);
    await field?.findAll('.multiselect__element .multiselect__option').at(index).trigger('click');
    await Vue.nextTick();
    return;
  }
  const option = field
    ?.findAllComponents({ name: 'SfSelectOption' })
    .wrappers.find(option => option.props('value') === value);
  await option?.trigger('click');
  await Vue.nextTick();
}

export async function chooseRadio (wrapper: ReturnType<typeof mount>, name: string, value: string) {
  const radio = wrapper
    .findAllComponents({ name: 'SfRadio' })
    .wrappers.find(field => field.props('name') === name && field.props('value') === value);
  radio?.vm.$emit('input', value);
  await Vue.nextTick();
}

export interface StoreProfile {
  name: 'petsies' | 'budsies',
  config: ConstructorConfig,
  /** A product with upgrades and its shipping item. */
  productId: string,
  shippingSku: string,
  /** A product that offers no upgrades. */
  plainProductId: string,
  /** Catalog item that prices the product without upgrades. */
  plainProductSku: string,
  /** Another product, its shipping item and the gift value (cents) after a California estimate without state tax. */
  otherProduct: { id: string, shippingSku: string, amountWithoutStateTax: number },
  stepOneTitle: string,
  /** The submitted builder choices' product SKU for `productId`. */
  builderSku: string,
  /** Upgrade codes saved after enabling the upgrades of `productId`. */
  retainedUpgradeCodes: string[],
  /** What the cart receives about the memorial question; nothing on a storefront without it. */
  memorialAttributes: Record<string, string>,
  /** Choice that turns the upgrades on, as the quick pick test finds it. */
  quickPickUpgradeInput: string,
  /** Gift value text after two of `productId` with the upgrades. */
  retainedTotal: string,
  /** Recap text shown only on step one for two of `productId`. */
  coversText: string
}

export const profiles: StoreProfile[] = [
  {
    name: 'petsies',
    config: petsiesConstructorConfig,
    productId: 'forevers_10',
    shippingSku: 'simpleForeversDog_small',
    plainProductId: 'pet_photo_blankets',
    plainProductSku: 'petsies_blankets_woven_size_50x60',
    otherProduct: { id: 'huggables', shippingSku: 'simplePetsiesHuggables', amountWithoutStateTax: 14000 },
    stepOneTitle: 'Build your gift card',
    builderSku: 'simpleForeversDog_small',
    retainedUpgradeCodes: ['sneak_peek'],
    memorialAttributes: { budsies_gift_card_memorial_answer: 'unanswered' },
    quickPickUpgradeInput: 'input[name=constructor-popular]',
    retainedTotal: '$440.00',
    coversText: 'Covers two Forevers'
  },
  {
    name: 'budsies',
    config: budsiesConstructorConfig,
    productId: 'budsie',
    shippingSku: 'simpleBudsie',
    plainProductId: 'commission',
    plainProductSku: 'specialtyCommission_bundle',
    otherProduct: { id: 'selfie', shippingSku: 'simpleSelfie', amountWithoutStateTax: 14000 },
    stepOneTitle: 'Build your gift',
    builderSku: 'CustomBudsie1_bundle',
    retainedUpgradeCodes: ['faux_furs', 'sneak_peek'],
    memorialAttributes: {},
    quickPickUpgradeInput: 'input[name=constructor-upgrades]',
    retainedTotal: '$470.00',
    coversText: 'Covers two Budsies'
  }
];

export const profileCases = profiles.map(profile => [profile.name, profile] as const);

export async function renderPage (profile: StoreProfile = profiles[0], attachTo?: HTMLElement) {
  const wrapper = mount(ConstructorPage, {
    attachTo,
    propsData: { config: profile.config },
    mocks: { $t: (key: string, vars: any = {}) => mockI18n.t(key, vars) }
  });
  await Vue.nextTick();
  await Vue.nextTick();
  return wrapper;
}

export const flush = () => new Promise(resolve => setTimeout(resolve, 0));

export async function fillNames (wrapper: ReturnType<typeof mount>, recipient = 'Alex', sender = 'Sam') {
  await wrapper.find('#constructor-recipient').setValue(recipient);
  await wrapper.find('#constructor-sender').setValue(sender);
}

/** Opens Amount with both names entered. */
export async function renderAmountPage (profile: StoreProfile = profiles[0]) {
  const wrapper = await renderPage(profile);
  await fillNames(wrapper);
  await wrapper.find('[data-next]').trigger('click');
  await flush();
  await Vue.nextTick();
  return wrapper;
}

export async function renderProductPage (profile: StoreProfile = profiles[0]) {
  const wrapper = await renderAmountPage(profile);
  await chooseRadio(wrapper, 'product', profile.productId);
  return wrapper;
}

/** The step's only primary action: the bar's button on Amount and on every mobile step. */
export async function pressBar (wrapper: ReturnType<typeof mount>) {
  await wrapper.find('[data-bar-action]').trigger('click');
  await flush();
  await Vue.nextTick();
}

/** Moves from Amount to Delivery and sends the card to the recipient, as the older form did. */
export async function openDelivery (wrapper: ReturnType<typeof mount>) {
  await pressBar(wrapper);
  await chooseDelivery(wrapper, 'direct');
}

export async function chooseDelivery (wrapper: ReturnType<typeof mount>, route: 'self' | 'direct') {
  await chooseRadio(wrapper, 'constructor-route', route);
}

/** The address field of the active destination. */
export const emailInput = (wrapper: ReturnType<typeof mount>) =>
  wrapper.find('#constructor-buyer-email').exists() ? wrapper.find('#constructor-buyer-email') : wrapper.find('#constructor-email');

afterEach(() => { jest.useRealTimers(); });

export function resetPageState () {
  jest.useFakeTimers({ doNotFake: ['setTimeout', 'clearTimeout', 'nextTick', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    .setSystemTime(new Date('2026-12-10T12:00:00Z'));
  const makeEntry = (prices: number[]) => ({
    status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {},
      prices: Object.fromEntries(prices.map((price, index) => [index + 1, price])) }
  });
  const shippingPrices: Record<string, Record<string, number[]>> = {
    simpleForeversDog_small: { US: [1595, 2290, 2985, 3580, 4175], CA: [2795, 3490, 6090, 6685, 7280] },
    simpleForeversDog_medium: { US: [1595, 1895, 2985, 3580, 4175], CA: [2795, 3490, 6090, 6685, 7280] },
    simpleForeversDog_large: { US: [1995, 2290, 3285, 3880, 4475], CA: [3095, 3790, 6390, 6985, 7580] },
    simpleGolfHeadCoversDog: { US: [695, 895, 1595, 1795, 1895], CA: [1595, 1992, 2795, 2895, 3090] },
    simplePetsiesHuggables: { US: [695, 895, 1595, 1795, 1895], CA: [1595, 1992, 2795, 2895, 3090] },
    pajamas_plaid: { US: [695, 895, 1595, 1795, 1895], CA: [1595, 1992, 2795, 2895, 3090] },
    simplePillow_large: { US: [695, 895, 1595, 1795, 1895], CA: [1595, 1992, 2795, 2895, 3090] },
    cutOutBlankets_no_background: { US: [995, 1295, 1895, 2195, 2495], CA: [1895, 2392, 3295, 3495, 3890] },
    simpleBudsie: { US: [1595, 2290, 2985, 3580, 4175], CA: [2795, 3490, 6090, 6685, 7280] },
    simpleSelfie: { US: [695, 895, 1595, 1795, 1895], CA: [1595, 1992, 2795, 2895, 3090] },
    specialtyCommission: { US: [695, 895, 1595, 1795, 1895], CA: [1595, 1992, 2795, 2895, 3090] }
  };
  Vue.set(mockGetters, 'giftCard/shippingAndTaxRates', Object.fromEntries(
    Object.entries(shippingPrices).flatMap(([sku, countries]) =>
      Object.entries(countries).map(([country, prices]) => [`${sku}:${country}`, makeEntry(prices)]))
  ));
  Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleForeversDog_medium:US:weighted_plushies',
    makeEntry([1950, 2985, 4175, 5365, 6555]));
  mockGetters['backend-settings/getSettingByCompositeKey'] = (key: string) =>
    key === 'giftCard' ? mockSettings : undefined;
  mockDispatch.mockReset().mockImplementation(resolveDispatch);
  mockCommit.mockReset();
  mockPush.mockClear();
  mockRoute.hash = '';
  mockGetters['currency/getCurrencyExchangeRate'] = 1;
  mockGetters['currency/getActiveCurrency'] = { symbol: '$' };
  mockGetters['user/isLoggedIn'] = false;
  mockGetters['persistedCustomerData/firstName'] = '';
  mockGetters['persistedCustomerData/lastName'] = '';
  mockGetters['persistedCustomerData/email'] = '';
  mockGetters['product/getProductBySkuDictionary'] = mockProducts;
}

export async function searchDestination (wrapper: ReturnType<typeof mount>, name: string, text: string) {
  const input = destinationField(wrapper, name)?.find('.multiselect__input');
  if (!input) throw new Error(`Missing ${name}`);
  await input.trigger('focus');
  (input.element as HTMLInputElement).value = text;
  await input.trigger('input');
  await Vue.nextTick();
  await Vue.nextTick();
}

export function destinationMatches (wrapper: ReturnType<typeof mount>, name: string) {
  return (destinationField(wrapper, name)?.findAll('.multiselect__element .multiselect__option').wrappers || [])
    .map(option => option.text());
}

export async function dismissDestination (wrapper: ReturnType<typeof mount>, name: string) {
  destinationField(wrapper, name)?.find('.multiselect__input').element
    .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
  await Vue.nextTick();
  await Vue.nextTick();
}
