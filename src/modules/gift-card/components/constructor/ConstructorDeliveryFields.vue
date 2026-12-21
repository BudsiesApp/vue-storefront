<template>
  <validation-observer
    ref="validationObserver"
    tag="div"
    class="constructor-fields"
  >
    <div class="_route">
      <SfHeading
        id="constructor-route-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Who should get the gift card email?')"
      />

      <div
        class="_routes"
        role="radiogroup"
        aria-labelledby="constructor-route-label"
      >
        <SfRadio
          :selected="emailToMe ? 'self' : 'direct'"
          value="self"
          name="constructor-route"
          class="_route-option"
          @input="emailToMe = true"
        >
          <template #label>
            <span class="_route-copy">
              <strong>{{ $t('Email it to me') }}</strong>
              <small>{{ $t('I’ll print it or forward it myself.') }}</small>
            </span>
          </template>
        </SfRadio>

        <SfRadio
          :selected="emailToMe ? 'self' : 'direct'"
          value="direct"
          name="constructor-route"
          class="_route-option"
          @input="emailToMe = false"
        >
          <template #label>
            <span class="_route-copy">
              <strong>{{ recipientCopy.emailToRecipient }}</strong>
              <small>{{ scheduling ? $t('Send it now or schedule a surprise.') : $t('Send it right after checkout.') }}</small>
            </span>
          </template>
        </SfRadio>
      </div>
    </div>

    <!-- Keyed so the two address fields, which share this place, never reuse each other's state. -->
    <validation-provider
      v-if="!value.emailToMe"
      key="recipient-email"
      v-slot="{ errors }"
      slim
      rules="required|email"
      :name="$t('Recipient email')"
    >
      <div
        ref="emailAnchor"
        class="_form-field"
      >
        <label for="constructor-email" class="_field-label">
          {{ recipientCopy.recipientEmailLabel }} *
        </label>

        <SfInput
          v-model.trim="email"
          name="constructor-email"
          type="email"
          autocomplete="email"
          :required="true"
          :valid="!emailTouched || !errors.length"
          :error-message="emailTouched ? errors[0] : ''"
          @blur="emailTouched = true"
        />
      </div>
    </validation-provider>

    <validation-provider
      v-else
      key="buyer-email"
      v-slot="{ errors }"
      slim
      rules="required|email"
      :name="$t('Your email')"
    >
      <div
        ref="buyerEmailAnchor"
        class="_form-field"
      >
        <label for="constructor-buyer-email" class="_field-label">
          {{ $t('Your email') }} *
        </label>

        <SfInput
          v-model.trim="buyerEmail"
          name="constructor-buyer-email"
          type="email"
          autocomplete="email"
          :required="true"
          :valid="!emailTouched || !errors.length"
          :error-message="emailTouched ? errors[0] : ''"
          @blur="emailTouched = true"
        />
      </div>
    </validation-provider>

    <div v-if="value.emailToMe" class="_self-note">
      <p class="_help">
        {{ $t('We’ll email you right after checkout. You’ll get a PDF to print at home and a high-resolution 4 × 6 image for a photo shop.') }}
      </p>
      <SfButton
        type="button"
        class="_guide-link sf-button--pure"
        data-print-guide
        @click="$emit('show-guide', $event)"
      >
        {{ $t('How to print your card') }}
      </SfButton>
    </div>

    <div
      v-else
      ref="timezoneAnchor"
      class="_delivery"
    >
      <constructor-delivery
        :value="value"
        :timezone-options="timezoneOptions"
        :christmas-available="christmasAvailable"
        :date-error="dateError"
        :christmas-error="christmasError"
        :delivery-time="deliveryTime"
        :heading="recipientCopy.deliveryHeading"
        :timezone-label="recipientCopy.timezoneLabel"
        :timezone-help="recipientCopy.timezoneHelp"
        @input="$emit('input', $event)"
      />
    </div>

    <SfButton
      type="button"
      class="_submit sf-button--full-width"
      data-submit
      :disabled="!ready || submitting"
      @click="onSubmit"
    >
      {{ $t('Add to Cart') }}
    </SfButton>
  </validation-observer>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, PropType, ref, shallowRef, watch } from 'vue';
import { ValidationObserver, ValidationProvider } from 'vee-validate';
import { SfButton, SfHeading, SfInput, SfRadio } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { ConstructorTimezoneOption, validConstructorDate } from '../../helpers/constructor-timezones';
import { getFieldAnchorName, useFormValidation } from 'theme/helpers/use-form-validation';
import ConstructorDelivery from './ConstructorDelivery.vue';

export interface CardDelivery {
  email: string;
  emailToMe: boolean;
  buyerEmail: string;
  delivery: 'now' | 'christmas' | 'date';
  deliveryDate: string;
  timezone: string;
}

export default defineComponent({
  name: 'ConstructorDeliveryFields',
  components: {
    SfButton,
    SfHeading,
    SfInput,
    SfRadio,
    ConstructorDelivery,
    ValidationObserver,
    ValidationProvider
  },
  props: {
    value: {
      type: Object as PropType<CardDelivery>,
      required: true
    },
    timezoneOptions: {
      type: Array as PropType<ConstructorTimezoneOption[]>,
      required: true
    },
    christmasAvailable: {
      type: Boolean,
      default: true
    },
    christmasError: { type: Boolean, default: false },
    deliveryTime: {
      type: String,
      required: true
    },
    recipientCopy: {
      type: Object as PropType<{
        deliveryHeading: string,
        timezoneLabel: string,
        timezoneHelp: string,
        emailToRecipient: string,
        recipientEmailLabel: string
      }>,
      required: true
    },
    ready: {
      type: Boolean,
      required: true
    },
    /** False when only immediate delivery is available. */
    scheduling: { type: Boolean, default: true },
    submitting: {
      type: Boolean,
      required: true
    }
  },
  setup (props, { emit }) {
    const i18n = useI18n();
    const validationObserver = shallowRef<InstanceType<typeof ValidationObserver> | null>(null);
    const emailAnchor = ref<HTMLElement | null>(null);
    const buyerEmailAnchor = ref<HTMLElement | null>(null);
    const timezoneAnchor = ref<HTMLElement | null>(null);
    const dateError = ref(false);

    watch(() => [props.value.deliveryDate, props.value.timezone], () => { dateError.value = false; });
    // A newly shown address reports a missing value only after blur or Add to Cart, like Other amount.
    const emailTouched = ref(false);
    watch(() => props.value.emailToMe, () => { emailTouched.value = false; });
    const { validateAndGoToFirstError } = useFormValidation(validationObserver, () => {
      const anchors: Record<string, HTMLElement | null> = {
        [getFieldAnchorName(i18n.t('Recipient email').toString())]: emailAnchor.value,
        [getFieldAnchorName(i18n.t('Your email').toString())]: buyerEmailAnchor.value,
        [getFieldAnchorName(i18n.t('Delivery date').toString())]: timezoneAnchor.value,
        [getFieldAnchorName(i18n.t('Recipient time zone').toString())]: timezoneAnchor.value
      };

      return Object.fromEntries(Object.entries(anchors).filter((entry): entry is [string, HTMLElement] => !!entry[1]));
    });

    function field<K extends keyof CardDelivery> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: CardDelivery[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    async function onSubmit () {
      emailTouched.value = true;
      const valid = await validateAndGoToFirstError();
      const scheduledDate = !props.value.emailToMe && props.value.delivery === 'date';
      dateError.value = scheduledDate && !!props.value.timezone && !validConstructorDate(props.value.deliveryDate, props.value.timezone, new Date());
      if (dateError.value && valid) timezoneAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (valid && !dateError.value) {
        emit('submit');
        await nextTick();
        if (props.christmasError) timezoneAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    return {
      email: field('email'),
      emailToMe: field('emailToMe'),
      buyerEmail: field('buyerEmail'),
      validationObserver,
      emailAnchor,
      buyerEmailAnchor,
      timezoneAnchor,
      onSubmit,
      dateError,
      emailTouched
    };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.constructor-fields {
  @include constructor-form;

  display: flex;
  flex-direction: column;
  // Text fields end with a line kept for their error, so the gap after them is small.
  gap: var(--spacer-xs);

  ._form-field {
    margin-top: 1.5rem;
  }

  ._form-field .sf-input {
    @include constructor-input;

    margin-top: 0.25rem;
  }

  ._routes {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-top: 0.75rem;
  }

  ._route-option {
    @include constructor-option;

    --radio-container-padding: 1rem;
    --radio-container-align-items: flex-start;
    --radio-background: transparent;

    &.sf-radio--is-active {
      background: $constructor-selected-background;
    }
  }

  ._route-copy {
    display: flex;
    flex-direction: column;
    color: $constructor-text;
    line-height: 1.35;

    strong {
      font-weight: var(--font-bold);
    }

    small {
      margin-top: 0.125rem;
      color: $constructor-muted;
      font-size: 0.875rem;
      font-weight: var(--font-light);
    }
  }

  ._self-note {
    margin-top: 0.25rem;

    ._help {
      margin: 0 0 0.25rem;
    }
  }

  ._guide-link {
    display: inline-flex;
    color: var(--gift-card-accent);
    font: inherit;
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  ._delivery {
    margin: 1.75rem 0 0;
    padding-top: 1.5rem;
    border-top: $constructor-border-width solid $constructor-divider-light;
  }

  ._submit {
    @include constructor-action;

    margin-top: 2rem;

    @include for-mobile {
      display: none;
    }
  }
}
</style>
