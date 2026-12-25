import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n, useRouter, useStore } from '@vue-storefront/core/application-services';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { ProductPrice } from '@vue-storefront/core/helpers/price';
import { getThumbnailPath } from '@vue-storefront/core/helpers';
import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { GET_ACTIVE_CURRENCY, GET_CURRENCY_EXCHANGE_RATE } from 'src/modules/currency';
import {
  PERSISTED_CUSTOMER_EMAIL,
  PERSISTED_CUSTOMER_FIRST_NAME,
  PERSISTED_CUSTOMER_LAST_NAME,
  SET_PERSISTED_CUSTOMER_EMAIL
} from 'src/modules/persisted-customer-data';
import ServerError from 'src/modules/shared/types/server-error';
import {
  adaptConstructorProductDefinition,
  ConstructorUpgrade,
  constructorValuation,
  getCatalogPrice
} from '../helpers/constructor-catalog';
import { ConstructorConfig, ConstructorProductDefinition } from '../helpers/constructor-config';
import { adaptGiftCardImage, makeBuilderChoices, makeConstructorCardOptions } from '../helpers/amasty-contract';
import { shippingCountries } from '../helpers/constructor-shipping';
import { shippingRatesKey } from '../helpers/constructor-shipping-and-tax-rates';
import { giftCardSku } from '../helpers/load-constructor-products';
import {
  ConstructorTimezoneOption,
  canonicalTimezone,
  christmasDeliveryAvailable,
  constructorSeasonYear,
  formatConstructorDeliveryTime,
  normalizeConstructorTimezone,
  validConstructorDate
} from '../helpers/constructor-timezones';
import { GiftCardImage } from '../types/GiftCardImage';
import { GiftCardMemorialAnswer } from '../types/GiftCardMemorialAnswer';
import { ShippingAndTaxRatesEntry } from '../types/GiftCardState';
import { useConstructorSummary } from './use-constructor-summary';

const countries: { code: string; name: string }[] = require('@vue-storefront/i18n/resource/countries.json');
const usStates: { id: number; name: string; code: string }[] = require('@vue-storefront/i18n/resource/states.json').US;
const unknownUsState = 'unknown';
const amountPresets = [50, 100, 150, 200];

function displayTimezone ({ value, label }: ConstructorTimezoneOption): ConstructorTimezoneOption {
  const suffix = ` (${value})`;
  if (!label.endsWith(suffix)) return { value, label };

  const name = label.slice(0, -suffix.length).replace(/ Standard Time$/, ' Time');
  const city = value.slice(value.lastIndexOf('/') + 1).replace(/_/g, ' ');
  return { value, label: `${name} (${city})` };
}

export function useConstructor (config: ConstructorConfig) {
  const store = useStore();
  const router = useRouter();
  const i18n = useI18n();
  const translate = (key: string, values: Record<string, string | number> = {}) => i18n.t(key, values).toString();
  const step = ref<1 | 2 | 3>(1);
  // Set while the card is edited from Delivery, so saving returns straight to it.
  const returnToDelivery = ref(false);
  const includeCharges = ref(true);
  const productId = ref('');
  const quantity = ref(1);
  const country = ref('US');
  const usState = ref(unknownUsState);
  const preferences = ref<string[]>([]);
  const memorialAnswer = ref<GiftCardMemorialAnswer>('unanswered');
  const amountChoice = ref('');
  const customAmount = ref('');
  const pickedDesignId = ref<number>();
  const recipient = ref('');
  const email = ref('');
  const emailToMe = ref(true);
  const buyerEmail = ref('');
  const sender = ref('');
  const message = ref('');
  const giftCardSettings = computed<{ deliveryTime: string; timezones: ConstructorTimezoneOption[] } | undefined>(() =>
    store.getters['backend-settings/getSettingByCompositeKey']('giftCard')
  );
  const constructorTimezoneOptions = computed(() => {
    const settings = giftCardSettings.value;
    if (!settings || !/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.deliveryTime || '')) return [];
    return (settings.timezones || []).filter(zone => canonicalTimezone(zone.value)).map(displayTimezone);
  });
  const schedulingAvailable = computed(() => constructorTimezoneOptions.value.length > 0);
  const delivery = ref<'now' | 'christmas' | 'date'>('now');
  const deliveryDate = ref('');
  // Only the recipient's delivery can be scheduled; the buyer's copy always goes immediately.
  const scheduledDelivery = computed(() => emailToMe.value ? 'now' : delivery.value);
  const scheduled = computed(() => scheduledDelivery.value !== 'now');
  const christmasAvailable = ref(false);
  const seasonYear = ref(0);
  const christmasError = ref(false);
  const timezone = ref('');
  watch(config.recipientCalendarCheck ? [delivery, timezone, emailToMe] : [delivery, emailToMe], () => { christmasError.value = false; });
  const deliveryTime = computed(() =>
    constructorTimezoneOptions.value.length ? formatConstructorDeliveryTime(giftCardSettings.value?.deliveryTime ?? '') : '');
  const submitting = ref(false);
  const products = computed<Record<string, Product>>(() => store.getters['product/getProductBySkuDictionary'] || {});
  const prices = computed<Record<string, ProductPrice>>(() =>
    Object.values(products.value).reduce<Record<string, ProductPrice>>((result, product) => {
      const price = getCatalogPrice(product);
      if (price && product.id != null) {
        result[product.id] = price;
      }
      return result;
    }, {})
  );
  const itemFor = (definition: ConstructorProductDefinition, memorial = false) =>
    adaptConstructorProductDefinition(definition, products.value, prices.value, memorial && config.memorialEnabled);
  const selectedProduct = computed(() => config.products.find(definition => definition.id === productId.value));
  const item = computed(() => selectedProduct.value ? itemFor(selectedProduct.value, memorialAnswer.value === 'yes') : undefined);
  const eligible = computed(() => item.value?.upgrades || []);
  const preferenceFor = (upgrade: ConstructorUpgrade) => config.preferenceFor(upgrade.option.sku as string);
  const active = computed(() => eligible.value.filter(upgrade => preferences.value.includes(preferenceFor(upgrade))));
  const upgradesEnabled = computed(() => active.value.length > 0);
  const upgradeSku = computed(() => active.value.some(upgrade => upgrade.option.sku === config.ratesUpgradeSku)
    ? config.ratesUpgradeSku : undefined);
  const cardProduct = computed(() => products.value[giftCardSku]);
  const designs = computed(() =>
    ((cardProduct.value?.gift_card_images_data || []) as GiftCardImage[]).map(adaptGiftCardImage)
  );
  // The answer reorders the picker; until the buyer picks a design, the selection is its first entry.
  const pickerDesigns = computed(() => config.memorialEnabled && memorialAnswer.value === 'yes'
    ? [...designs.value.filter(image => image.isMemorial), ...designs.value.filter(image => !image.isMemorial)]
    : designs.value);
  const selectedDesign = computed(() =>
    designs.value.find(image => image.id === pickedDesignId.value) ?? pickerDesigns.value[0]);
  const designId = computed({
    get: () => selectedDesign.value?.id,
    set: (id: number | undefined) => { pickedDesignId.value = id; }
  });
  const amountError = computed(() => {
    if (amountChoice.value !== 'other') return '';
    const value = Number(customAmount.value);
    const minimum = Number(cardProduct.value?.am_open_amount_min);
    const maximum = Number(cardProduct.value?.am_open_amount_max);
    return customAmount.value.trim() && Number.isInteger(value) && value >= minimum && value <= maximum
      ? '' : translate('Enter a whole dollar amount between {min} and {max}.', { min: String(minimum), max: String(maximum) });
  });
  const selectedAmount = computed(() => amountChoice.value === 'other' ? Number(customAmount.value) : Number(amountChoice.value));
  const ready = computed(() => !!cardProduct.value && !!selectedDesign.value && (!productId.value || !!item.value));
  const ratesKey = computed(() => selectedProduct.value ? shippingRatesKey(selectedProduct.value.shippingSku, country.value, upgradeSku.value) : '');
  const ratesEntry = computed<ShippingAndTaxRatesEntry | undefined>(() =>
    store.getters['giftCard/shippingAndTaxRates'][ratesKey.value]);
  const ratesStatus = computed(() => {
    if (!includeCharges.value) return 'excluded';
    const entry = ratesEntry.value;
    if (!entry || entry.status === 'loading') return 'loading';
    if (entry.status === 'failed') return 'failed';
    return entry.rates.prices[quantity.value] === null ? 'unavailable' : 'ready';
  });
  const showUsState = computed(() => !!productId.value && includeCharges.value && country.value === 'US');
  const stateOptions: { value: string; name: string; code?: string }[] = [
    { value: unknownUsState, name: translate('I don\'t know') },
    ...usStates.map(({ id, name, code }) => ({ value: String(id), name, code }))
  ];
  const selectedStateName = computed(() =>
    showUsState.value && usState.value !== unknownUsState
      ? stateOptions.find(option => option.value === usState.value)?.name || ''
      : '');
  const valuation = computed(() => {
    if (item.value && !includeCharges.value) {
      return constructorValuation({ ...item.value, upgrades: active.value }, quantity.value, upgradesEnabled.value, 0, 0, 0);
    }
    const entry = ratesEntry.value;
    if (!item.value || !entry || entry.status !== 'loaded') return undefined;
    const shipping = entry.rates.prices[quantity.value];
    if (shipping === null) return undefined;
    const regionRates = selectedStateName.value ? entry.rates.regionTaxRates[Number(usState.value)] : undefined;
    const taxRates = regionRates || entry.rates;
    return constructorValuation({ ...item.value, upgrades: active.value }, quantity.value, upgradesEnabled.value, shipping,
      taxRates.goodsTaxRate, taxRates.shippingTaxRate);
  });
  const amount = computed(() => amountChoice.value
    ? (amountError.value ? undefined : selectedAmount.value * 100)
    : valuation.value?.valueCents);
  const countryOptions = countries.filter(option => shippingCountries.includes(option.code));
  const formatDisplay = (usd: number) => `${store.getters[GET_ACTIVE_CURRENCY].symbol}${(usd * store.getters[GET_CURRENCY_EXCHANGE_RATE]).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const finalPrice = (price: { regular: number; special: number | null }) => price.special ?? price.regular;
  const upgradeTotal = (list: ConstructorUpgrade[]) =>
    list.reduce((sum, upgrade) => sum + Math.round(finalPrice(upgrade.price) * 100), 0) / 100;
  const upgradesPrice = computed(() => upgradeTotal(active.value));
  const formatWhole = (usd: number) => formatDisplay(usd).replace(/\.00$/, '');
  const upgradeThumbnail = (image: string) =>
    /^https?:\/\//.test(image) ? image : getThumbnailPath(image, 210, 210, '');
  const productThumbnail = (image: string) => getThumbnailPath(image, 240, 240, 'product');
  const productLabel = (definition: ConstructorProductDefinition) => {
    const name = translate(definition.name);
    return definition.variant ? `${name} · ${translate(definition.variant)}` : name;
  };

  const formattedAmount = computed(() => {
    return amount.value === undefined ? '' : formatDisplay(amount.value / 100);
  });
  const productOptions = computed(() =>
    config.products.map(definition => {
      const catalogItem = itemFor(definition);
      return {
        id: definition.id,
        name: translate(definition.name),
        variant: definition.variant ? translate(definition.variant) : undefined,
        caption: translate(definition.caption),
        badge: definition.badge ? translate(definition.badge) : undefined,
        transparentImage: !!definition.imagePath,
        image: definition.imagePath || (catalogItem?.product.image ? productThumbnail(catalogItem.product.image) : undefined),
        price: catalogItem ? formatDisplay(finalPrice(catalogItem.price)) : undefined
      };
    })
  );
  const upgradeCopy = (upgrade: ConstructorUpgrade) =>
    config.copy.upgradeCopy(productId.value, upgrade.option.sku as string);
  const upgradeOptions = computed(() =>
    eligible.value.map(upgrade => {
      const copy = upgradeCopy(upgrade);
      return {
        sku: upgrade.option.sku as string,
        name: translate(copy.name),
        preference: preferenceFor(upgrade),
        image: upgrade.option.thumbnailUrl ? upgradeThumbnail(upgrade.option.thumbnailUrl) : undefined,
        description: translate(copy.description),
        price: formatDisplay(finalPrice(upgrade.price))
      };
    })
  );
  const memorialPreferences = config.memorialEnabled
    ? config.products.flatMap(definition => definition.memorialSkus || []).map(config.preferenceFor)
    : [];
  // Unchecking also removes the keepsakes the current product hides, in the same update.
  const memorialChecked = computed({
    get: () => memorialAnswer.value === 'yes',
    set: (checked: boolean) => {
      memorialAnswer.value = checked ? 'yes' : 'unanswered';
      if (!checked) preferences.value = preferences.value.filter(preference => !memorialPreferences.includes(preference));
    }
  });
  const upgradeName = computed(() => active.value.map(upgrade => translate(upgradeCopy(upgrade).name)).join(', '));
  const summaryRows = useConstructorSummary(config, { amountChoice, item, quantity,
    product: selectedProduct, productLabel: computed(() => selectedProduct.value ? productLabel(selectedProduct.value) : ''),
    upgradeName, country, selectedStateName, upgradesEnabled,
    ratesStatus, valuation, upgradesPrice, formatDisplay, translate });

  // A name the buyer typed or edited is theirs; only an empty field or an untouched prefill follows the session.
  let prefilledSender = '';
  const updateSender = () => {
    const current = sender.value.trim();
    if (current && current !== prefilledSender) return;
    sender.value = store.getters['user/isLoggedIn']
      ? [store.getters[PERSISTED_CUSTOMER_FIRST_NAME], store.getters[PERSISTED_CUSTOMER_LAST_NAME]]
          .filter(Boolean)
          .join(' ')
          .trim()
      : '';
    prefilledSender = sender.value;
  };
  // The account's email while signed in, from this tab or synchronized from another one.
  const readAccountEmail = (): string =>
    store.getters['user/isLoggedIn'] ? store.getters[PERSISTED_CUSTOMER_EMAIL] || '' : '';
  const accountEmail = computed<string>(readAccountEmail);
  let prefilledBuyerEmail = '';
  const fillEmptyBuyerEmail = () => {
    if (step.value === 3 && !buyerEmail.value) {
      buyerEmail.value = store.getters[PERSISTED_CUSTOMER_EMAIL] || '';
      prefilledBuyerEmail = buyerEmail.value;
    }
  };
  watch(step, fillEmptyBuyerEmail);
  // Signing in or switching accounts replaces the address; signing out clears it only while it is still the prefill.
  watch(accountEmail, (current) => {
    if (current) {
      buyerEmail.value = current;
      prefilledBuyerEmail = current;
    } else if (buyerEmail.value === prefilledBuyerEmail) {
      buyerEmail.value = '';
      prefilledBuyerEmail = '';
    }
  });
  const updateSession = () => {
    updateSender();
    fillEmptyBuyerEmail();
  };
  const events = ['session-after-started', 'user-after-loggedin', 'user-after-logout'];
  onMounted(() => {
    const shippingSkus = config.products.map(definition => definition.shippingSku);
    const loadRates = () => shippingSkus.forEach(sku => {
      store.dispatch('giftCard/loadShippingAndTaxRates', { sku, countryId: country.value });
    });
    loadRates();
    watch(country, loadRates);
    watch(ratesKey, () => {
      if (upgradeSku.value && selectedProduct.value) {
        store.dispatch('giftCard/loadShippingAndTaxRates', {
          sku: selectedProduct.value.shippingSku, countryId: country.value, upgradeSku: upgradeSku.value
        });
      }
    }, { immediate: true });
    updateSender();
    events.forEach(event => EventBus.$on(event, updateSession));
    if (giftCardSettings.value?.deliveryTime && constructorTimezoneOptions.value.length) {
      const now = new Date();
      seasonYear.value = constructorSeasonYear(constructorTimezoneOptions.value, giftCardSettings.value.deliveryTime, now) || 0;
      christmasAvailable.value = !!seasonYear.value;
    }
    timezone.value = normalizeConstructorTimezone(
      constructorTimezoneOptions.value,
      Intl.DateTimeFormat().resolvedOptions().timeZone
    );
  });
  onBeforeUnmount(() => events.forEach(event => EventBus.$off(event, updateSession)));

  async function submit () {
    if (
      submitting.value || !ready.value || (!amountChoice.value && !item.value) || !cardProduct.value || amount.value === undefined || !designId.value
    ) {
      return;
    }
    const now = new Date();
    // Christmas stays offered while any zone is before delivery time, but the recipient's own Dec 25 may already be past.
    if (scheduledDelivery.value === 'christmas' && (
      !christmasDeliveryAvailable(constructorTimezoneOptions.value, giftCardSettings.value?.deliveryTime || '', now, seasonYear.value) ||
      (config.recipientCalendarCheck && !validConstructorDate(`${seasonYear.value}-12-25`, timezone.value, now))
    )) {
      christmasError.value = true;
      return;
    }
    submitting.value = true;
    try {
      // The destination, address and account are fixed for the whole add, whatever the form shows when it resolves.
      const toBuyer = emailToMe.value;
      const submittedEmail = toBuyer ? buyerEmail.value : email.value;
      const submittedAccount = readAccountEmail();
      const options = makeConstructorCardOptions({
        imageId: designId.value,
        amountCents: amount.value,
        sender: sender.value.trim(),
        recipient: recipient.value.trim(),
        email: submittedEmail,
        message: message.value,
        scheduled: scheduled.value,
        date: scheduledDelivery.value === 'date' ? deliveryDate.value : undefined,
        timezone: timezone.value,
        year: seasonYear.value
      });
      const productToAdd = {
        ...cardProduct.value,
        qty: 1,
        product_option: {
          extension_attributes: {
            am_giftcard_options: options,
            ...(config.memorialEnabled ? { budsies_gift_card_memorial_answer: memorialAnswer.value } : {}),
            budsies_gift_card_builder_choices: {
              email_to: toBuyer ? 'buyer' : 'recipient',
              ...(selectedProduct.value && item.value ? {
                ...makeBuilderChoices(
                  selectedProduct.value.variantSku,
                  quantity.value,
                  active.value.map(upgrade => upgrade.option.sku as string),
                  country.value
                ),
                include_shipping_and_tax: includeCharges.value
              } : {})
            }
          }
        }
      };
      const addResult = await store.dispatch('cart/addItem', { productToAdd });
      // Local validation and the stock check reject the card with an error notification instead of throwing.
      const rejections = (addResult?.clientNotifications || []).filter((notification: { type: string }) => notification.type === 'error');

      if (rejections.length) {
        await Promise.all(rejections.map((notification: { type: string }) => store.dispatch('notification/spawnNotification', notification)));
        return;
      }

      // A sign-in or sign-out during the request, read from the live store because the page may be gone, must not bring back what the session just cleared.
      if (toBuyer && readAccountEmail() === submittedAccount) {
        store.commit(SET_PERSISTED_CUSTOMER_EMAIL, submittedEmail);
      }

      await router.push(localizedRoute({ name: 'detailed-cart' }));
    } catch (error) {
      // A server rejection is already reported by the cart request with the same text, so it shows once.
      await store.dispatch('notification/spawnNotification', {
        type: 'danger',
        message: error instanceof ServerError ? error.message : translate('Unable to add the gift card. Please try again.'),
        action1: { label: translate('OK') }
      });
    } finally {
      submitting.value = false;
    }
  }

  return {
    step,
    returnToDelivery,
    includeCharges,
    memorialChecked,
    seasonYear,
    christmasError,
    productId,
    selectedProduct,
    quantity,
    country,
    usState,
    showUsState,
    stateOptions,
    selectedStateName,
    preferences,
    memorialAnswer,
    upgradesEnabled,
    amountChoice,
    customAmount,
    amountError,
    amountPresets,
    designId,
    recipient,
    email,
    emailToMe,
    buyerEmail,
    sender,
    message,
    scheduled,
    delivery,
    deliveryDate,
    christmasAvailable,
    timezone,
    // Another cart change blocks the add too
    submitting: computed(() => submitting.value || !!store.getters['cart/getIsAdding']),
    item,
    cardProduct,
    designs,
    pickerDesigns,
    selectedDesign,
    ready,
    ratesStatus,
    canContinue: computed(() => ready.value && amount.value !== undefined),
    amount,
    countryOptions,
    formatDisplay,
    formatWhole,
    upgradesPrice: computed(() => formatDisplay(upgradeTotal(eligible.value))),
    shippingAmount: computed(() => valuation.value ? formatDisplay(valuation.value.shippingCents / 100) : ''),
    taxesAmount: computed(() => valuation.value ? formatDisplay(valuation.value.taxCents / 100) : ''),
    submit,
    constructorTimezoneOptions,
    schedulingAvailable,
    deliveryTime,
    formattedAmount,
    productOptions,
    upgradeName,
    upgradeOptions,
    summaryRows,
    valuation
  };
}
