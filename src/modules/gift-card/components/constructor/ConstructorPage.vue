<template>
  <main class="gift-card-constructor has-mobile-sticky-bar" :class="{ '-step2': step === 2 }">
    <slot name="hero" :scheduling="schedulingAvailable" />

    <section class="_constructor">
      <header class="_heading">
        <ol class="_stepper">
          <li class="_step" :class="step === 1 ? '-active' : '-done'" :aria-current="step === 1 ? 'step' : undefined">
            <span class="_step-circle" aria-hidden="true">
              <svg v-if="step === 2" viewBox="0 0 16 16" width="16" height="16"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
              <template v-else>1</template>
            </span>
            <span class="_step-label">{{ $t(config.copy.stepOneTitle) }}</span>
          </li>
          <li class="_step-line" aria-hidden="true" />
          <li class="_step" :class="{ '-active': step === 2 }" :aria-current="step === 2 ? 'step' : undefined">
            <span class="_step-circle" aria-hidden="true">2</span>
            <span class="_step-label">{{ $t('Personalize & send') }}</span>
          </li>
        </ol>

        <div class="_title-row">
          <SfButton v-if="step === 2" type="button" class="_back sf-button--pure" @click="step = 1">
            {{ $t('← Back to step 1') }}
          </SfButton>
          <SfHeading
            class="_step-title sf-heading--no-underline"
            :level="1"
            :title="stepTitle"
          />
        </div>
      </header>

      <p
        v-if="!ready"
        ref="catalogAlert"
        class="_error"
        role="alert"
      >
        {{ $t('Gift options could not be loaded. Please try again later.') }}
      </p>

      <div
        class="_layout"
        :class="{ '-step2': step === 2 }"
      >
        <constructor-selection
          ref="selectionControl"
          v-show="step === 1"
          v-model="selection"
          class="_step1"
          :config="config"
          :memorial-preferences="memorialPreferences"
          :product-options="productOptions"
          :country-options="countryOptions"
          :state-options="stateOptions"
          :show-state="showUsState"
          :upgrades="upgradeOptions"
          :upgrades-amount="upgradesPrice"
          :shipping-label="shippingLabel"
          :shipping-amount="shippingAmount"
          :taxes-label="taxesLabel"
          :taxes-amount="taxesAmount"
          :presets="amountPresets"
          :minimum="Number(cardProduct && cardProduct.am_open_amount_min)"
          :maximum="Number(cardProduct && cardProduct.am_open_amount_max)"
          :amount-error="amountError"
        />

        <div v-if="step === 2" ref="previewAnchor" class="_preview">
          <constructor-preview-panel
            v-model="designId"
            :template="selectedDesign"
            :designs="pickerDesigns"
            :show-designs="step === 2"
            :recipient="recipient"
            :sender="sender"
            :message="message"
            :balance="amount"
          />
        </div>

        <constructor-fields
          ref="fields"
          v-show="step === 2"
          v-model="personalization"
          class="_fields"
          :timezone-options="constructorTimezoneOptions"
          :christmas-available="christmasAvailable"
          :christmas-error="christmasError"
          :delivery-time="deliveryTime"
          :recipient-copy="recipientCopy"
          :message-placeholder="messagePlaceholder"
          :ready="canContinue"
          :submitting="submitting"
          :card-fonts="cardFonts"
          @submit="submit"
          @show-preview="showPreview"
        >
          <template #summary>
            <constructor-mini-summary
              :label="recapLabel"
              v-if="(item || amountChoice) && step === 2"
              :recap="giftRecap"
              :amount="formattedAmount"
              :balance="recipientCopy.balance"
              @edit="step = 1"
            />
          </template>
        </constructor-fields>

        <div v-if="step === 1" class="_summary">
          <constructor-summary
            :rows="summaryRows"
            :explanation="valueExplanation"
            :title="$t(config.copy.summaryTitle).toString()"
            :card-title="$t(config.copy.summaryCardTitle).toString()"
            :arrival-note="$t(config.copy.arrivalNote(schedulingAvailable)).toString()"
            :rates-status="productId ? ratesStatus : 'amount'"
            :country="countryName"
            :amount="formattedAmount"
            @next="next"
          >
            <template #preview>
              <constructor-preview
                v-if="selectedDesign"
                :template="selectedDesign"
                :recipient="recipient"
                :sender="sender"
                :message="message"
                :balance="amount"
              />
            </template>
          </constructor-summary>
        </div>
      </div>
      <slot v-if="step === 1" name="promotion" />
      <div class="_mobile-bar">
        <div class="_bar-value">
          <span>{{ $t('Gift card value') }}</span>
          <strong>{{ formattedAmount || '—' }}</strong>
        </div>
        <SfButton v-if="step === 1" type="button" class="_bar-action" @click="next">
          {{ $t('Next') }}
        </SfButton>
        <SfButton v-else type="button" class="_bar-action" :disabled="submitting" @click="submitFromBar">
          {{ $t('Add to Cart') }}
        </SfButton>
      </div>
    </section>

    <slot name="how-it-works" :scheduling="schedulingAvailable" />
    <slot name="reviews" />
    <slot name="faq" :scheduling="schedulingAvailable" />
  </main>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, onMounted, PropType, ref, watch } from 'vue';
import { SfButton, SfHeading } from '@storefront-ui/vue';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { emitPageRenderedEvent, ProductEvent } from 'src/modules/shared';
import { usesCardFormat } from '../../helpers/card-text-fit';
import { ConstructorConfig } from '../../helpers/constructor-config';
import { useDesignImagePreload } from '../../composables/use-design-image-preload';
import { useEmojiSheet } from '../../composables/use-emoji-sheet';
import { useConstructorCopy } from '../../composables/use-constructor-copy';
import { useConstructor } from '../../composables/use-constructor';
import ConstructorPreviewPanel from './ConstructorPreviewPanel.vue';
import ConstructorPreview from './ConstructorPreview.vue';
import ConstructorSelection from './ConstructorSelection.vue';
import ConstructorFields from './ConstructorFields.vue';
import ConstructorSummary from './ConstructorSummary.vue';
import ConstructorMiniSummary from './ConstructorMiniSummary.vue';

export default defineComponent({
  name: 'GiftCardConstructor',
  components: {
    SfHeading,
    SfButton,
    ConstructorPreviewPanel,
    ConstructorPreview,
    ConstructorSelection,
    ConstructorFields,
    ConstructorSummary,
    ConstructorMiniSummary
  },
  props: {
    config: {
      type: Object as PropType<ConstructorConfig>,
      required: true
    }
  },
  setup (props) {
    const state = useConstructor(props.config);
    useDesignImagePreload(state.designs, { memorialFirst: props.config.memorialEnabled });
    useEmojiSheet(state.designs);
    const previewAnchor = ref<HTMLElement | null>(null);
    const catalogAlert = ref<HTMLElement | null>(null);
    const selectionControl = ref<{ scrollToAmount: () => void } | null>(null);
    const fields = ref<{ onSubmit: () => Promise<void>; focusRecipient: () => void } | null>(null);
    const next = () => {
      if (state.canContinue.value) {
        state.step.value = 2;
        nextTick(() => fields.value?.focusRecipient());
      } else if (state.amount.value !== undefined) catalogAlert.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else selectionControl.value?.scrollToAmount();
    };
    const showPreview = () => previewAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const submitFromBar = () => fields.value?.onSubmit();
    const selection = computed({
      get: () => ({
        product: state.productId.value,
        quantity: state.quantity.value,
        country: state.country.value,
        usState: state.usState.value,
        preferences: state.preferences.value,
        memorialAnswer: state.memorialAnswer.value,
        amountChoice: state.amountChoice.value,
        customAmount: state.customAmount.value
      }),
      set: value => {
        state.productId.value = value.product;
        state.quantity.value = value.quantity;
        state.country.value = value.country;
        state.usState.value = value.usState;
        state.preferences.value = value.preferences;
        state.memorialAnswer.value = value.memorialAnswer;
        state.amountChoice.value = value.amountChoice;
        state.customAmount.value = value.customAmount;
      }
    });
    const personalization = computed({
      get: () => ({
        recipient: state.recipient.value,
        email: state.email.value,
        emailToMe: state.emailToMe.value,
        buyerEmail: state.buyerEmail.value,
        sender: state.sender.value,
        message: state.message.value,
        delivery: state.delivery.value,
        deliveryDate: state.deliveryDate.value,
        timezone: state.timezone.value
      }),
      set: value => {
        state.recipient.value = value.recipient;
        state.email.value = value.email;
        state.emailToMe.value = value.emailToMe;
        state.buyerEmail.value = value.buyerEmail;
        state.sender.value = value.sender;
        state.message.value = value.message;
        state.delivery.value = value.delivery;
        state.deliveryDate.value = value.deliveryDate;
        state.timezone.value = value.timezone;
      }
    });
    onMounted(() => {
      emitPageRenderedEvent();
      if (state.cardProduct.value) {
        EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, state.cardProduct.value);
        return;
      }
      const stop = watch(state.cardProduct, product => {
        if (!product) return;
        stop();
        EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, product);
      });
    });
    // The selected card's font for each field, when it prints with the card format's faces.
    const cardFonts = computed(() => {
      const design = state.selectedDesign.value;
      if (!design || !usesCardFormat(design.cardFormat)) return undefined;
      return Object.fromEntries(design.fields.map(field => [field.name, field.fontFamily]));
    });
    const memorialPreferences = props.config.products
      .flatMap(product => product.memorialSkus || [])
      .map(props.config.preferenceFor);
    return { ...state, ...useConstructorCopy(props.config, state), cardFonts, memorialPreferences, selection, personalization, previewAnchor, catalogAlert, selectionControl, fields, next, showPreview, submitFromBar };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

$summary-width: 22.5rem;
$step-circle-size: 2.25rem;
$step-circle-mobile-size: 1.75rem;
$step-line-width: 3.75rem;
$step-todo-background: #e2e5ec;
$back-column-width: 7.5rem;

.gift-card-constructor {
  @include constructor-form;

  ._mobile-bar {
    display: none;
  }

  ._constructor {
    display: flex;
    flex-direction: column;
    gap: 2rem;
    box-sizing: content-box;
    max-width: $constructor-max-width;
    margin: auto;
    padding: 3rem var(--spacer-base) 5rem;
    color: $constructor-text;
  }

  ._heading {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2rem;
  }

  ._stepper {
    display: flex;
    align-items: center;
    gap: var(--spacer-base);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  ._step {
    display: flex;
    align-items: center;
    gap: var(--spacer-base);
    color: $constructor-muted;
    font-size: 0.9375rem;
    line-height: 1.35;

    &.-active,
    &.-done {
      color: $constructor-text;
      font-weight: var(--font-bold);
    }
  }

  ._step-circle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: $step-circle-size;
    height: $step-circle-size;
    border-radius: 50%;
    background: $step-todo-background;
    color: $constructor-muted;
    font-size: 1rem;
    font-weight: var(--font-bold);

  }

  ._step.-active ._step-circle,
  ._step.-done ._step-circle {
    background: var(--gift-card-accent);
    color: var(--c-white);
  }

  ._step-line {
    width: $step-line-width;
    height: 2px;
    background: $constructor-border;
  }

  ._title-row {
    display: grid;
    grid-template-columns: $back-column-width minmax(0, 1fr) $back-column-width;
    align-items: center;
    width: 100%;
  }

  ._back {
    grid-column: 1;
    justify-self: start;
    display: inline-flex;
    color: $constructor-navy;
    font: inherit;
    font-size: 0.9375rem;
    font-weight: var(--font-bold);
    white-space: nowrap;
    cursor: pointer;
  }

  ._step-title {
    --heading-title-font-size: 2.625rem;
    --heading-title-font-weight: var(--font-bold);
    --heading-title-color: var(--gift-card-title-color, #{$constructor-navy});
    --heading-title-margin: 0;

    grid-column: 2;
    line-height: 1.2;
    text-align: center;
  }

  ._layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, $summary-width);
    grid-template-areas: 'step1 summary';
    gap: 2.5rem;
    align-items: start;

    &.-step2 {
      grid-template-areas: 'preview fields';
    }
  }

  ._step1 {
    grid-area: step1;
  }

  ._preview {
    grid-area: preview;
  }

  ._summary {
    grid-area: summary;
  }

  ._fields {
    grid-area: fields;
  }

  ._step1,
  ._preview,
  ._summary,
  ._fields {
    min-width: 0;
  }

  ._error {
    margin: 0;
    color: var(--widget-error-message-color, var(--c-danger-variant));
    text-align: center;
  }

  @include for-mobile {
    // The fixed bar's clearance follows all page content, so sections keep their own spacing.
    padding-bottom: var(--mobile-sticky-bar-height);

    ._constructor {
      gap: var(--spacer-lg);
      padding: var(--spacer-lg) var(--spacer-base);
    }

    ._heading {
      align-items: stretch;
      gap: var(--spacer-lg);
    }

    ._stepper {
      justify-content: center;
      gap: 0.625rem;
    }

    ._step {
      gap: 0.625rem;
      font-size: 0.875rem;
    }

    ._step-label {
      max-width: 5.25rem;
    }

    ._step-circle {
      flex: none;
      width: $step-circle-mobile-size;
      height: $step-circle-mobile-size;
      font-size: 0.875rem;
    }

    ._step-line {
      width: 1.875rem;
    }

    ._title-row {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--spacer-xs);
    }

    ._back {
      font-size: 0.875rem;
    }

    ._step-title {
      --heading-title-font-size: 1.875rem;

      align-self: stretch;
    }

    &.-step2 ._step-title {
      text-align: left;
    }

    ._layout {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: 'step1' 'summary';
      gap: var(--spacer-lg);

      &.-step2 {
        grid-template-areas: 'preview' 'fields';
      }
    }

    ._mobile-bar {
      position: fixed;
      z-index: 20;
      bottom: 0;
      left: 0;
      right: 0;
      display: flex;
      box-sizing: border-box;
      height: var(--mobile-sticky-bar-height);
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0 var(--spacer-base);
      border-top: 1px solid $constructor-border;
      background: var(--c-white);
      box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
    }

    ._bar-value {
      display: flex;
      flex-direction: column;
      color: $constructor-muted;
      font-size: 0.875rem;

      strong {
        color: var(--gift-card-accent);
        font-size: 1.375rem;
        font-weight: var(--font-bold);
        line-height: 1.2;
      }
    }

    ._bar-action {
      @include constructor-action;

      min-width: min(10.5rem, 50%);
    }
  }
}
</style>
