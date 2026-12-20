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
  const stepTitle = computed(() => t(state.step.value === 1 ? copy.stepOneTitle : 'Personalize & send'));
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
  const recapLabel = computed(() => t(copy.recapLabel(!!state.amountChoice.value)));
  const destination = computed(() => state.selectedStateName.value || countryPhrase.value);
  const shippingLabel = computed(() => t(copy.shippingLabel, { country: destination.value }));
  const taxesLabel = computed(() => copy.taxesLabel ? t(copy.taxesLabel, { country: destination.value }) : '');
  const valueExplanation = computed(() => t(copy.valueExplanation(!!state.productId.value)));
  const messagePlaceholder = computed(() => t(copy.messagePlaceholder(!!state.amountChoice.value, state.productId.value)));
  const name = computed(() => state.recipient.value.trim());
  const recipientCopy = computed(() => {
    if (!name.value) {
      return {
        deliveryHeading: t('When should they get it?'),
        timezoneLabel: t('Their time zone'),
        timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if they live somewhere else.'),
        balance: t(copy.balance.anonymous)
      };
    }
    const values = { name: name.value };
    return {
      deliveryHeading: t('When should {name} get it?', values),
      timezoneLabel: t('{name}\'s time zone', values),
      timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if {name} lives somewhere else.', values),
      balance: t(copy.balance.named, values)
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
    messagePlaceholder,
    recipientCopy
  };
}
