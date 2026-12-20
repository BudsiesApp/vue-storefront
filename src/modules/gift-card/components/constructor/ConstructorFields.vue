<template>
  <validation-observer
    ref="validationObserver"
    tag="div"
    class="constructor-fields"
  >
    <validation-provider
      v-slot="{ errors }"
      slim
      rules="required"
      :name="$t('Recipient name')"
    >
      <div
        ref="recipientAnchor"
        class="_form-field"
      >
        <label for="constructor-recipient" class="_field-label">
          {{ $t('Recipient name') }} *
        </label>

        <SfInput
          v-model="recipient"
          name="constructor-recipient"
          :required="true"
          :valid="!errors.length"
          :error-message="errors[0]"
          :aria-describedby="unprintable.recipient ? 'constructor-recipient-unprintable' : undefined"
        />
        <p
          v-if="unprintable.recipient"
          id="constructor-recipient-unprintable"
          class="_unprintable"
        >
          {{ $t("Emoji and some special characters can't be printed on the card and will show as boxes.") }}
        </p>
      </div>
    </validation-provider>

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
          {{ $t('Recipient email') }} *
        </label>

        <SfInput
          v-model.trim="email"
          name="constructor-email"
          type="email"
          autocomplete="email"
          :required="true"
          :valid="!errors.length"
          :error-message="errors[0]"
        />
      </div>
    </validation-provider>

    <validation-provider
      v-if="value.emailToMe"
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
          :valid="!buyerEmailTouched || !errors.length"
          :error-message="buyerEmailTouched ? errors[0] : ''"
          @blur="buyerEmailTouched = true"
        />
      </div>
    </validation-provider>

    <SfCheckbox
      v-model="emailToMe"
      class="_checkbox"
      name="constructor-email-to-me"
      :label="$t('Email it to me instead — I’ll give it in person')"
    />

    <validation-provider
      v-slot="{ errors }"
      slim
      rules="required"
      :name="$t('Your name')"
    >
      <div
        ref="senderAnchor"
        class="_form-field"
      >
        <label for="constructor-sender" class="_field-label">
          {{ $t('Your name') }} *
        </label>

        <SfInput
          v-model="sender"
          name="constructor-sender"
          autocomplete="name"
          :required="true"
          :valid="!errors.length"
          :error-message="errors[0]"
          :aria-describedby="unprintable.sender ? 'constructor-sender-unprintable' : undefined"
        />
        <p
          v-if="unprintable.sender"
          id="constructor-sender-unprintable"
          class="_unprintable"
        >
          {{ $t("Emoji and some special characters can't be printed on the card and will show as boxes.") }}
        </p>
      </div>
    </validation-provider>

    <div class="_custom-message-container">
      <label for="constructor-message" class="_field-label">
        {{ $t('Your message') }}
      </label>

      <textarea
        id="constructor-message"
        ref="messageInput"
        v-model="message"
        class="_custom-message"
        :maxlength="messageLimit"
        rows="3"
        :placeholder="messagePlaceholder"
        :aria-describedby="unprintable.message ? 'constructor-message-unprintable' : undefined"
      />

      <p
        v-if="unprintable.message"
        id="constructor-message-unprintable"
        class="_unprintable"
      >
        {{ $t("Emoji and some special characters can't be printed on the card and will show as boxes.") }}
      </p>

      <span class="_counter">
        {{ $t('{count} / {limit}', { count: message.length, limit: messageLimit }) }}
      </span>
    </div>

    <SfButton type="button" class="_preview-link sf-button--pure mobile-only" @click="$emit('show-preview')">
      {{ $t('↑ See your card preview') }}
    </SfButton>

    <div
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

    <slot name="summary" />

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
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, PropType, ref, shallowRef, watch } from 'vue';
import { ValidationObserver, ValidationProvider } from 'vee-validate';
import { SfButton, SfCheckbox, SfInput } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { ConstructorTimezoneOption, validConstructorDate } from '../../helpers/constructor-timezones';
import { getFieldAnchorName, useFormValidation } from 'theme/helpers/use-form-validation';
import ConstructorDelivery from './ConstructorDelivery.vue';
import { cardTextParts } from '../../helpers/card-glyphs';

export interface CardPersonalization {
  recipient: string;
  email: string;
  emailToMe: boolean;
  buyerEmail: string;
  sender: string;
  message: string;
  delivery: 'now' | 'christmas' | 'date';
  deliveryDate: string;
  timezone: string;
}

const MESSAGE_LIMIT = 240;

export default defineComponent({
  name: 'ConstructorFields',
  components: {
    SfButton,
    SfCheckbox,
    SfInput,
    ConstructorDelivery,
    ValidationObserver,
    ValidationProvider
  },
  props: {
    value: {
      type: Object as PropType<CardPersonalization>,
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
      type: Object as PropType<{ deliveryHeading: string, timezoneLabel: string, timezoneHelp: string }>,
      required: true
    },
    messagePlaceholder: {
      type: String,
      required: true
    },
    ready: {
      type: Boolean,
      required: true
    },
    submitting: {
      type: Boolean,
      required: true
    },
    /** The font family of each field when the selected card prints with the card format's faces: characters a face lacks print as boxes. */
    cardFonts: { type: Object as PropType<Record<string, string> | undefined>, default: undefined }
  },
  setup (props, { emit }) {
    const i18n = useI18n();
    const validationObserver = shallowRef<InstanceType<typeof ValidationObserver> | null>(null);
    const recipientAnchor = ref<HTMLElement | null>(null);
    const emailAnchor = ref<HTMLElement | null>(null);
    const buyerEmailAnchor = ref<HTMLElement | null>(null);
    const senderAnchor = ref<HTMLElement | null>(null);
    const timezoneAnchor = ref<HTMLElement | null>(null);
    const messageInput = ref<HTMLTextAreaElement | null>(null);
    const dateError = ref(false);

    // The message box grows with its text from its three-row height. While step 2 is hidden it has
    // no size to measure and keeps that height; a new width rewraps the text, so it fits again.
    function fitMessage () {
      const input = messageInput.value;
      if (!input) return;
      input.style.height = 'auto';
      if (!input.scrollHeight) return;
      input.style.height = `${input.scrollHeight + input.offsetHeight - input.clientHeight}px`;
    }
    let messageObserver: ResizeObserver | undefined;
    let messageWidth = 0;
    onMounted(() => {
      fitMessage();
      messageObserver = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width === messageWidth) return;
        messageWidth = entry.contentRect.width;
        // Resizing the observed box inside the callback triggers "ResizeObserver loop" errors.
        requestAnimationFrame(fitMessage);
      });
      if (messageInput.value) messageObserver.observe(messageInput.value);
    });
    onBeforeUnmount(() => messageObserver?.disconnect());
    watch(() => props.value.message, fitMessage, { flush: 'post' });

    watch(() => [props.value.deliveryDate, props.value.timezone], () => { dateError.value = false; });
    // A newly shown Your email reports a missing address only after blur or Add to Cart, like Other amount.
    const buyerEmailTouched = ref(false);
    watch(() => props.value.emailToMe, () => { buyerEmailTouched.value = false; });
    const { validateAndGoToFirstError } = useFormValidation(validationObserver, () => {
      const anchors: Record<string, HTMLElement | null> = {
        [getFieldAnchorName(i18n.t('Recipient name').toString())]: recipientAnchor.value,
        [getFieldAnchorName(i18n.t('Recipient email').toString())]: emailAnchor.value,
        [getFieldAnchorName(i18n.t('Your email').toString())]: buyerEmailAnchor.value,
        [getFieldAnchorName(i18n.t('Your name').toString())]: senderAnchor.value,
        [getFieldAnchorName(i18n.t('Delivery date').toString())]: timezoneAnchor.value,
        [getFieldAnchorName(i18n.t('Recipient time zone').toString())]: timezoneAnchor.value
      };

      return Object.fromEntries(Object.entries(anchors).filter((entry): entry is [string, HTMLElement] => !!entry[1]));
    });

    function field<K extends keyof CardPersonalization> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: CardPersonalization[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    // Advisory only: it neither validates nor changes the text.
    const unprintable = computed(() => {
      const lacks = (field: string, text: string) => !!props.cardFonts && cardTextParts(text, props.cardFonts[field]).some(part => part.missing);
      return { recipient: lacks('to', props.value.recipient), sender: lacks('from', props.value.sender), message: lacks('message', props.value.message) };
    });

    async function onSubmit () {
      buyerEmailTouched.value = true;
      const valid = await validateAndGoToFirstError();
      dateError.value = props.value.delivery === 'date' && !!props.value.timezone && !validConstructorDate(props.value.deliveryDate, props.value.timezone, new Date());
      if (dateError.value && valid) timezoneAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (valid && !dateError.value) {
        emit('submit');
        await nextTick();
        if (props.christmasError) timezoneAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    function focusRecipient () {
      const input = recipientAnchor.value?.querySelector('input');
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: 'center' });
    }
    return {
      focusRecipient,
      messageLimit: MESSAGE_LIMIT,
      recipient: field('recipient'),
      email: field('email'),
      emailToMe: field('emailToMe'),
      buyerEmail: field('buyerEmail'),
      sender: field('sender'),
      message: field('message'),
      validationObserver,
      recipientAnchor,
      emailAnchor,
      buyerEmailAnchor,
      senderAnchor,
      timezoneAnchor,
      messageInput,
      onSubmit,
      dateError,
      unprintable,
      buyerEmailTouched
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

  ._form-field .sf-input {
    @include constructor-input;

    margin-top: 0.25rem;
  }

  // A field never shows the note and its required error at once, so the note takes the error's line.
  ._form-field .sf-input + ._unprintable {
    margin-top: calc(var(--font-xs) * -1.2);
  }

  ._checkbox {
    margin-bottom: 1.25rem;
    color: $constructor-text;
    font-weight: var(--font-light);
    line-height: 1.35;

    --checkbox-font: var(--font-light) 1rem/1.35 var(--font-family-secondary);
    --checkbox-border-color: #{$constructor-control-border};

    // The input is hidden, so the keyboard focus ring is drawn on its box.
    ::v-deep input:focus-visible + .sf-checkbox__checkmark {
      outline: 2px solid var(--gift-card-accent);
      outline-offset: 2px;
    }

    &.sf-checkbox--is-active {
      --checkbox-border-color: var(--gift-card-accent);
      --checkbox-background: var(--gift-card-accent);
    }
  }

  ._custom-message {
    display: block;
    box-sizing: border-box;
    width: 100%;
    margin-top: 0.25rem;
    padding: 0.75rem 1rem;
    border: $constructor-border-width solid var(--gift-card-underline);
    border-radius: 0;
    color: $constructor-text;
    font-family: var(--font-family-primary);
    font-size: 1rem;
    font-weight: var(--font-light);
    line-height: 1.35;
    resize: none;
    // The box is sized to its text, but scrollHeight is a whole number of pixels, so text whose
    // height ends in a fraction would overflow by less than a pixel and show a scrollbar.
    overflow-y: hidden;

    &:focus {
      outline: 2px solid var(--gift-card-accent);
      outline-offset: 0;
    }
  }

  ._unprintable {
    margin: 0.375rem 0 0;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
    line-height: 1.35;
  }

  ._counter {
    display: block;
    margin-top: 0.375rem;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
    text-align: right;
  }

  ._preview-link {
    align-self: flex-start;
    display: inline-flex;
    color: $constructor-navy;
    font: inherit;
    font-size: 0.875rem;
    margin-top: 1.25rem;
    font-weight: var(--font-bold);
    cursor: pointer;
  }

  ._delivery {
    margin: 1.75rem 0 1.25rem;
  }

  ._submit {
    @include constructor-action;

    margin-top: 1.25rem;
  }
}
</style>
