<template>
  <validation-observer
    ref="validationObserver"
    tag="div"
    class="constructor-personal"
  >
    <constructor-designs
      class="_designs"
      :value="designId"
      :designs="designs"
      :memorial-enabled="memorialEnabled"
      :memorial="memorial"
      @input="$emit('update:design-id', $event)"
      @update:memorial="$emit('update:memorial', $event)"
    />

    <div class="_names">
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
            v-model="recipientModel"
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
            v-model="senderModel"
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
    </div>

    <div class="_custom-message-container">
      <label for="constructor-message" class="_field-label">
        {{ $t('Your message') }} <span class="_optional">{{ $t('(optional)') }}</span>
      </label>

      <textarea
        id="constructor-message"
        ref="messageInput"
        v-model="messageModel"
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

    <slot />
  </validation-observer>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, PropType, ref, shallowRef, watch } from 'vue';
import { ValidationObserver, ValidationProvider } from 'vee-validate';
import { SfInput } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { getFieldAnchorName, useFormValidation } from 'theme/helpers/use-form-validation';
import { cardTextParts } from '../../helpers/card-glyphs';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';
import ConstructorDesigns from './ConstructorDesigns.vue';

export const MESSAGE_LIMIT = 240;

export default defineComponent({
  name: 'ConstructorPersonal',
  components: { SfInput, ConstructorDesigns, ValidationObserver, ValidationProvider },
  props: {
    designs: {
      type: Array as PropType<ReturnType<typeof adaptGiftCardImage>[]>,
      required: true
    },
    designId: { type: Number, default: undefined },
    memorialEnabled: { type: Boolean, default: false },
    memorial: { type: Boolean, default: false },
    recipient: { type: String, required: true },
    sender: { type: String, required: true },
    message: { type: String, required: true },
    messagePlaceholder: { type: String, required: true },
    /** The font family of each field when the selected card prints with the card format's faces: characters a face lacks print as boxes. */
    cardFonts: { type: Object as PropType<Record<string, string> | undefined>, default: undefined }
  },
  setup (props, { emit }) {
    const i18n = useI18n();
    const validationObserver = shallowRef<InstanceType<typeof ValidationObserver> | null>(null);
    const recipientAnchor = ref<HTMLElement | null>(null);
    const senderAnchor = ref<HTMLElement | null>(null);
    const messageInput = ref<HTMLTextAreaElement | null>(null);

    // The message box grows with its text from its three-row height. While its step is hidden it has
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
    watch(() => props.message, fitMessage, { flush: 'post' });

    const { validateAndGoToFirstError } = useFormValidation(validationObserver, () => {
      const anchors: Record<string, HTMLElement | null> = {
        [getFieldAnchorName(i18n.t('Recipient name').toString())]: recipientAnchor.value,
        [getFieldAnchorName(i18n.t('Your name').toString())]: senderAnchor.value
      };

      return Object.fromEntries(Object.entries(anchors).filter((entry): entry is [string, HTMLElement] => !!entry[1]));
    });

    function field (key: 'recipient' | 'sender' | 'message') {
      return computed({
        get: () => props[key],
        set: (value: string) => emit(`update:${key}`, value)
      });
    }

    // Advisory only: it neither validates nor changes the text.
    const unprintable = computed(() => {
      const lacks = (name: string, text: string) => !!props.cardFonts && cardTextParts(text, props.cardFonts[name]).some(part => part.missing);
      return { recipient: lacks('to', props.recipient), sender: lacks('from', props.sender), message: lacks('message', props.message) };
    });

    async function validate () {
      return validateAndGoToFirstError();
    }

    async function focusRecipient () {
      await nextTick();
      const input = recipientAnchor.value?.querySelector('input');
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: 'center' });
    }

    return {
      validate,
      focusRecipient,
      messageLimit: MESSAGE_LIMIT,
      recipientModel: field('recipient'),
      senderModel: field('sender'),
      messageModel: field('message'),
      validationObserver,
      recipientAnchor,
      senderAnchor,
      messageInput,
      unprintable
    };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.constructor-personal {
  @include constructor-form;

  display: flex;
  flex-direction: column;
  gap: 2.25rem;

  @include for-mobile {
    gap: var(--spacer-lg);
  }

  ._names {
    display: flex;
    flex-direction: column;
    // Text fields end with a line kept for their error, so the gap after them is small.
    gap: var(--spacer-xs);
  }

  ._form-field .sf-input {
    @include constructor-input;

    margin-top: 0.25rem;
  }

  // A field never shows the note and its required error at once, so the note takes the error's line.
  ._form-field .sf-input + ._unprintable {
    margin-top: calc(var(--font-xs) * -1.2);
  }

  ._optional {
    font-weight: var(--font-light);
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
}
</style>
