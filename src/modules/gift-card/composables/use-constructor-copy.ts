import { computed } from 'vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { ConstructorConfig } from '../helpers/constructor-config';
import { constructorQuantityPhrase } from '../helpers/constructor-labels';
import { countryPhrases } from '../helpers/constructor-shipping';
import { useConstructor } from './use-constructor';

export function useConstructorCopy (config: ConstructorConfig, state: ReturnType<typeof useConstructor>) {
  const { copy } = config;
  const i18n = useI18n();
  const t = (key: string, values: Record<string, string | number> = {}) => i18n.t(key, values).toString();
  const stepTitle = computed(() => t(
    ['', copy.stepOneTitle, 'Choose your gift card amount', 'Send your gift card'][state.step.value]
  ));
  const countryName = computed(() =>
    state.countryOptions.find(option => option.code === state.country.value)?.name || ''
  );
  const countryPhrase = computed(() => {
    const phrase = countryPhrases[state.country.value];
    return phrase ? t(phrase) : countryName.value;
  });
  const stateRecap = (recap: string) =>
    state.selectedStateName.value ? `${recap} · ${state.selectedStateName.value}, ${countryName.value}` : recap;
  const giftRecap = computed(() => {
    if (state.amountChoice.value) {
      return state.amount.value === undefined ? '' : t('{amount} gift card', { amount: state.formatWhole(state.amount.value / 100) });
    }
    if (!state.selectedProduct.value) return '';
    const phrase = constructorQuantityPhrase(state.selectedProduct.value.id, state.quantity.value);
    if (!state.upgradeOptions.value.length) return stateRecap(t(phrase.key, phrase.values));
    return stateRecap(copy.upgradeRecap(t, phrase, state.upgradesEnabled.value, state.upgradeName.value));
  });
  const recapLabel = computed(() => t(copy.recapLabel(!!state.amountChoice.value, state.includeCharges.value)));
  const destination = computed(() => state.selectedStateName.value || countryPhrase.value);
  const shippingLabel = computed(() => t(copy.shippingLabel, { country: destination.value }));
  const taxesLabel = computed(() => copy.taxesLabel ? t(copy.taxesLabel, { country: destination.value }) : '');
  const roundingNote = computed(() => state.valuation.value?.roundingCents ? t('Rounded up to the nearest $5') : '');
  // The note under the value: how a calculated value was rounded, or what a preset or custom amount can buy.
  const valueExplanation = computed(() => {
    if (state.productId.value) return roundingNote.value;
    return state.amountChoice.value ? t(copy.amountExplanation) : t('Choose an amount or a product to see the gift card value.');
  });
  const messagePlaceholder = computed(() => t(copy.messagePlaceholder(!!state.amountChoice.value || !state.productId.value, state.productId.value)));
  const name = computed(() => state.recipient.value.trim());
  const recipientCopy = computed(() => {
    if (!name.value) {
      return {
        deliveryHeading: t('When should they get it?'),
        timezoneLabel: t('Their time zone'),
        timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if they live somewhere else.'),
        balance: t(copy.balance.anonymous),
        emailToRecipient: t('Email it to the recipient'),
        recipientEmailLabel: t('Recipient email'),
        upgradesHelp: t('We’ll add the cost to the card. They can choose the upgrades when ordering.'),
        shippingHelp: t('The gift card itself arrives by email. These estimates are for shipping and tax on their future order.'),
        chargesOffNote: t('They pay shipping and tax at checkout.')
      };
    }
    const values = { name: name.value };
    return {
      deliveryHeading: t('When should {name} get it?', values),
      timezoneLabel: t('{name}\'s time zone', values),
      timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if {name} lives somewhere else.', values),
      balance: t(copy.balance.named, values),
      emailToRecipient: t('Email it to {name}', values),
      recipientEmailLabel: t('{name}’s email', values),
      upgradesHelp: t('We’ll add the cost to the card. {name} can choose the upgrades when ordering.', values),
      shippingHelp: t('The gift card itself arrives by email. These estimates are for shipping and tax on {name}’s future order.', values),
      chargesOffNote: t('{name} pays shipping and tax at checkout.', values)
    };
  });
  return {
    stepTitle,
    countryName,
    giftRecap,
    recapLabel,
    shippingLabel,
    taxesLabel,
    valueExplanation,
    roundingNote,
    messagePlaceholder,
    recipientCopy
  };
}
