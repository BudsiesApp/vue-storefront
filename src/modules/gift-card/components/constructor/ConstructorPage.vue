<template>
  <main
    ref="root"
    class="gift-card-constructor has-mobile-sticky-bar"
    :class="`-step${step}`"
  >
    <slot name="hero" :scheduling="schedulingAvailable" />

    <section class="_constructor">
      <header class="_heading">
        <ol class="_stepper">
          <template v-for="(name, index) in stepNames">
            <li v-if="index" :key="`line-${index}`" class="_step-line" aria-hidden="true" />
            <li
              :key="name"
              class="_step"
              :class="stepState(index + 1)"
            >
              <button
                type="button"
                class="_step-button"
                :disabled="stepState(index + 1) !== '-done'"
                :aria-current="step === index + 1 ? 'step' : undefined"
                :data-step="index + 1"
                @click="goTo(index + 1)"
              >
                <span class="_step-circle" aria-hidden="true">
                  <svg v-if="stepState(index + 1) === '-done'" viewBox="0 0 16 16" width="16" height="16"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  <template v-else>{{ index + 1 }}</template>
                </span>
                <span class="_step-label">{{ $t(name) }}</span>
              </button>
            </li>
          </template>
        </ol>

        <div class="_title-row">
          <SfButton
            v-if="step > 1"
            type="button"
            class="_back sf-button--pure"
            @click="back"
          >
            ← {{ $t('Back') }}
          </SfButton>
          <SfHeading
            class="_step-title sf-heading--no-underline"
            :level="1"
            :title="stepTitle"
          />
        </div>

        <p v-if="step === 1" class="_intro">
          {{ $t('You’ll choose the gift card amount in the next step.') }}
        </p>
      </header>

      <p
        v-if="!ready"
        class="_error"
        role="alert"
      >
        {{ $t('Gift options could not be loaded. Please try again later.') }}
      </p>

      <div class="_layout">
        <constructor-preview-panel
          class="_panel"
          :step="step"
          :template="selectedDesign"
          :recipient="recipient"
          :sender="sender"
          :message="message"
          :balance="amount"
          :value-text="formattedAmount"
          :for-label="forLabel"
          :guide-link="guideLinkOnCard"
          @edit="editCard"
          @zoom="showZoom"
          @show-guide="showGuide"
        />

        <div class="_content">
          <template v-if="step === 1">
            <constructor-personal
              ref="personal"
              :designs="pickerDesigns"
              :design-id="designId"
              :memorial-enabled="config.memorialEnabled"
              :memorial="memorialChecked"
              :recipient="recipient"
              :sender="sender"
              :message="message"
              :message-placeholder="messagePlaceholder"
              :card-fonts="cardFonts"
              @update:design-id="designId = $event"
              @update:memorial="memorialChecked = $event"
              @update:recipient="recipient = $event"
              @update:sender="sender = $event"
              @update:message="message = $event"
            >
              <SfButton
                type="button"
                class="_next sf-button--full-width desktop-only"
                data-next
                @click="next"
              >
                {{ returnToDelivery ? $t('Save and return to delivery') : $t('Next: Choose an amount') }}
              </SfButton>
            </constructor-personal>
          </template>

          <template v-else-if="step === 2">
            <constructor-selection
              v-model="selection"
              :config="config"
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
              :shipping-help="recipientCopy.shippingHelp"
              :charges-off-note="recipientCopy.chargesOffNote"
              :upgrades-help="recipientCopy.upgradesHelp"
              :presets="amountPresets"
              :minimum="Number(cardProduct && cardProduct.am_open_amount_min)"
              :maximum="Number(cardProduct && cardProduct.am_open_amount_max)"
              :amount-error="amountError"
            />

            <constructor-summary
              class="_calculation"
              :rows="summaryRows"
              :explanation="valueExplanation"
              :card-title="$t(config.copy.summaryCardTitle).toString()"
              :arrival-note="$t(config.copy.arrivalNote(schedulingAvailable)).toString()"
              :rates-status="productId ? ratesStatus : 'amount'"
              :country="countryName"
              :amount="formattedAmount"
            />
          </template>

          <template v-else>
            <constructor-mini-summary
              v-if="item || amountChoice"
              :label="recapLabel"
              :recap="giftRecap"
              :amount="formattedAmount"
              :balance="recipientCopy.balance"
              :rows="amountChoice ? [] : summaryRows"
              :charges-note="chargesNote"
              :rounding-note="roundingNote"
              @edit="editAmount"
            />

            <constructor-delivery-fields
              ref="deliveryFields"
              v-model="deliveryValue"
              :timezone-options="constructorTimezoneOptions"
              :christmas-available="christmasAvailable"
              :christmas-error="christmasError"
              :delivery-time="deliveryTime"
              :recipient-copy="recipientCopy"
              :ready="canContinue"
              :scheduling="schedulingAvailable"
              :submitting="submitting"
              @submit="submit"
              @show-guide="showGuide"
            />
          </template>
        </div>
      </div>

      <div
        class="_bar"
        :class="{ '-floating': barFloating }"
      >
        <div class="_bar-value">
          <span>{{ $t('Gift card value') }}</span>
          <strong :class="{ '-unknown': !formattedAmount }">{{ formattedAmount || '—' }}</strong>
        </div>

        <div class="_bar-end">
          <span class="_bar-note desktop-only" aria-live="polite">{{ step === 2 && !canContinue ? $t('Choose an amount to continue.') : '' }}</span>
          <SfButton
            type="button"
            class="_bar-action"
            data-bar-action
            :disabled="barDisabled"
            @click="barAction"
          >
            <span class="desktop-only">{{ barLabel.desktop }}</span>
            <span class="mobile-only">{{ barLabel.mobile }}</span>
          </SfButton>
        </div>
      </div>
      <div ref="barSentinel" class="_bar-sentinel" aria-hidden="true" />

      <slot name="promotion" />
    </section>

    <slot name="how-it-works" :scheduling="schedulingAvailable" />
    <slot name="reviews" />
    <slot name="faq" :scheduling="schedulingAvailable" />

    <constructor-card-zoom
      :visible="zoomOpen"
      :template="selectedDesign"
      :recipient="recipient"
      :sender="sender"
      :message="message"
      :balance="amount"
      @close="closeZoom"
    />
    <constructor-print-guide :visible="guideOpen" @close="closeGuide" />
  </main>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, PropType, ref, watch } from 'vue';
import { SfButton, SfHeading } from '@storefront-ui/vue';
import { useI18n, useRoute } from '@vue-storefront/core/application-services';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { emitPageRenderedEvent, ProductEvent } from 'src/modules/shared';
import { usesCardFormat } from '../../helpers/card-text-fit';
import { ConstructorConfig } from '../../helpers/constructor-config';
import { useDesignImagePreload } from '../../composables/use-design-image-preload';
import { useEmojiSheet } from '../../composables/use-emoji-sheet';
import { useConstructorCopy } from '../../composables/use-constructor-copy';
import { useConstructor } from '../../composables/use-constructor';
import ConstructorPreviewPanel from './ConstructorPreviewPanel.vue';
import ConstructorPersonal from './ConstructorPersonal.vue';
import ConstructorSelection from './ConstructorSelection.vue';
import ConstructorDeliveryFields from './ConstructorDeliveryFields.vue';
import ConstructorSummary from './ConstructorSummary.vue';
import ConstructorMiniSummary from './ConstructorMiniSummary.vue';
import ConstructorPrintGuide from './ConstructorPrintGuide.vue';
import ConstructorCardZoom from './ConstructorCardZoom.vue';

const stepNames = ['Personalize', 'Amount', 'Delivery'];

export default defineComponent({
  name: 'GiftCardConstructor',
  components: {
    SfHeading,
    SfButton,
    ConstructorPreviewPanel,
    ConstructorPersonal,
    ConstructorSelection,
    ConstructorDeliveryFields,
    ConstructorSummary,
    ConstructorMiniSummary,
    ConstructorPrintGuide,
    ConstructorCardZoom
  },
  props: {
    config: {
      type: Object as PropType<ConstructorConfig>,
      required: true
    }
  },
  setup (props) {
    const i18n = useI18n();
    const route = useRoute();
    const state = useConstructor(props.config);
    const copy = useConstructorCopy(props.config, state);
    useDesignImagePreload(state.designs, { memorialFirst: props.config.memorialEnabled });
    useEmojiSheet(state.designs);
    const root = ref<HTMLElement | null>(null);
    const personal = ref<{ validate: () => Promise<boolean> } | null>(null);
    const deliveryFields = ref<{ onSubmit: () => Promise<void> } | null>(null);
    const barSentinel = ref<HTMLElement | null>(null);
    const barFloating = ref(false);
    const guideOpen = ref(false);
    let guideOpener: HTMLElement | null = null;
    const zoomOpen = ref(false);
    let zoomOpener: HTMLElement | null = null;
    const { step, returnToDelivery, canContinue } = state;

    // Completed steps are the only actionable ones; during a direct card edit that is Delivery alone.
    const stepState = (index: number) => {
      if (index === step.value) return '-active';
      if (returnToDelivery.value) return index === 3 ? '-done' : '';
      return index < step.value ? '-done' : '';
    };
    const scrollToTop = async () => {
      await nextTick();
      const top = root.value?.querySelector('._constructor')?.getBoundingClientRect().top ?? 0;
      const header = Number.parseFloat(root.value?.style.getPropertyValue('--site-header-height') || '0');
      window.scrollTo({ top: Math.max(0, top + window.scrollY - header) });
    };
    const open = (target: 1 | 2 | 3) => {
      step.value = target;
      return scrollToTop();
    };
    // After a successful Next the keyboard continues from the new step's heading into its controls; the scroll stays as it is.
    const advance = async (target: 2 | 3) => {
      await open(target);
      const title = root.value?.querySelector<HTMLElement>('._step-title h1');
      title?.setAttribute('tabindex', '-1');
      title?.focus({ preventScroll: true });
    };
    // Only Delivery returns straight to itself after a card edit; Amount continues to Amount like Back does.
    const editCard = () => {
      returnToDelivery.value = step.value === 3;
      return open(1);
    };
    // A name can disappear after Personalize, such as a prefilled sender when the session ends.
    const namesMissing = () => !state.recipient.value.trim() || !state.sender.value.trim();
    const reviewNames = async (fromDelivery: boolean) => {
      returnToDelivery.value = fromDelivery;
      await open(1);
      await personal.value?.validate();
    };
    const submit = () => namesMissing() ? reviewNames(true) : state.submit();
    const editAmount = () => open(2);
    const back = () => open(step.value === 3 ? 2 : 1);
    async function next () {
      if (step.value === 1) {
        if (!(await personal.value?.validate())) return;
        const direct = returnToDelivery.value;
        returnToDelivery.value = false;
        await advance(direct && canContinue.value ? 3 : 2);
        return;
      }
      if (step.value === 2 && canContinue.value) {
        if (namesMissing()) return reviewNames(false);
        await advance(3);
      }
    }
    function goTo (target: number) {
      if (stepState(target) !== '-done') return;
      if (target === 3) return next();
      if (target === 1 && step.value === 3) return editCard();
      return open(target as 1 | 2);
    }
    const barAction = () => step.value === 3 ? deliveryFields.value?.onSubmit() : next();
    const barDisabled = computed(() => step.value === 2 ? !canContinue.value : step.value === 3 && (!canContinue.value || state.submitting.value));
    const barLabel = computed(() => {
      const mobile = step.value === 3 ? i18n.t('Add to Cart').toString() : i18n.t('Next').toString();
      return { mobile, desktop: step.value === 2 ? i18n.t('Next: Delivery').toString() : mobile };
    });

    const showZoom = () => {
      zoomOpener = document.activeElement as HTMLElement | null;
      zoomOpen.value = true;
    };
    const closeZoom = async () => {
      zoomOpen.value = false;
      await nextTick();
      zoomOpener?.focus({ preventScroll: true });
    };
    const showGuide = () => {
      guideOpener = document.activeElement as HTMLElement | null;
      guideOpen.value = true;
    };
    const closeGuide = async () => {
      guideOpen.value = false;
      await nextTick();
      guideOpener?.focus({ preventScroll: true });
    };
    // One guide link per step: in the note under the card on Personalize, among the card's links on Amount, and on Delivery only below Your email.
    const guideLinkOnCard = computed(() => step.value === 2);

    const selection = computed({
      get: () => ({
        product: state.productId.value,
        quantity: state.quantity.value,
        country: state.country.value,
        usState: state.usState.value,
        preferences: state.preferences.value,
        includeCharges: state.includeCharges.value,
        amountChoice: state.amountChoice.value,
        customAmount: state.customAmount.value
      }),
      set: value => {
        state.productId.value = value.product;
        state.quantity.value = value.quantity;
        state.country.value = value.country;
        state.usState.value = value.usState;
        state.preferences.value = value.preferences;
        state.includeCharges.value = value.includeCharges;
        state.amountChoice.value = value.amountChoice;
        state.customAmount.value = value.customAmount;
      }
    });
    const deliveryValue = computed({
      get: () => ({
        email: state.email.value,
        emailToMe: state.emailToMe.value,
        buyerEmail: state.buyerEmail.value,
        delivery: state.delivery.value,
        deliveryDate: state.deliveryDate.value,
        timezone: state.timezone.value
      }),
      set: value => {
        state.email.value = value.email;
        state.emailToMe.value = value.emailToMe;
        state.buyerEmail.value = value.buyerEmail;
        state.delivery.value = value.delivery;
        state.deliveryDate.value = value.deliveryDate;
        state.timezone.value = value.timezone;
      }
    });

    // A bar is floating while the end of the constructor is still below the screen; once that end is reached, the bar is docked.
    // The constructor itself is observed too, so that a jump from far below the form to a place above its end is noticed.
    let barObserver: IntersectionObserver | undefined;

    // The card panel stays below the sticky site header, so its offset follows that header's height.
    let headerObserver: ResizeObserver | undefined;
    onMounted(() => {
      emitPageRenderedEvent();
      const constructorSection = root.value?.querySelector('._constructor');
      if (barSentinel.value && constructorSection) {
        const sentinel = barSentinel.value;
        barObserver = new IntersectionObserver(() => {
          barFloating.value = sentinel.getBoundingClientRect().top > document.documentElement.clientHeight;
        });
        barObserver.observe(sentinel);
        barObserver.observe(constructorSection);
      }
      const header = document.querySelector('._floating-elements');
      if (header && root.value) {
        const update = () => root.value?.style.setProperty('--site-header-height', `${header.getBoundingClientRect().height}px`);
        update();
        headerObserver = new ResizeObserver(update);
        headerObserver.observe(header);
      }
      if (route.hash === '#printing') showGuide();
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
    onBeforeUnmount(() => {
      headerObserver?.disconnect();
      barObserver?.disconnect();
    });

    // The selected card's font for each field, when it prints with the card format's faces.
    const cardFonts = computed(() => {
      const design = state.selectedDesign.value;
      if (!design || !usesCardFormat(design.cardFormat)) return undefined;
      return Object.fromEntries(design.fields.map(field => [field.name, field.fontFamily]));
    });
    const forLabel = computed(() => {
      const name = state.recipient.value.trim();
      return name ? i18n.t('For {name}', { name }).toString() : i18n.t('For your recipient').toString();
    });
    const chargesNote = computed(() => state.includeCharges.value
      ? i18n.t('Includes estimated shipping & tax to {country}', { country: copy.countryName.value }).toString()
      : i18n.t('Shipping & tax not included').toString());
    return {
      ...state,
      ...copy,
      stepNames,
      cardFonts,
      forLabel,
      chargesNote,
      selection,
      deliveryValue,
      root,
      barSentinel,
      barFloating,
      personal,
      deliveryFields,
      submit,
      guideOpen,
      zoomOpen,
      showZoom,
      closeZoom,
      guideLinkOnCard,
      barDisabled,
      barLabel,
      stepState,
      goTo,
      back,
      next,
      editCard,
      editAmount,
      barAction,
      showGuide,
      closeGuide
    };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

$step-circle-size: 2.25rem;
$step-circle-mobile-size: 1.75rem;
$step-line-width: 3.75rem;
$step-todo-background: #e2e5ec;
$back-column-width: 7.5rem;
$amount-bar-height: 5.375rem;

.gift-card-constructor {
  @include constructor-form;

  &.-step2 {
    --amount-bar-height: #{$amount-bar-height};
  }

  ._constructor {
    --constructor-gap: var(--spacer-lg);

    display: flex;
    flex-direction: column;
    gap: var(--constructor-gap);
    box-sizing: border-box;
    max-width: 1190px;
    margin: auto;
    padding: 3rem var(--spacer-lg) var(--spacer-lg);
    color: $constructor-text;
  }

  ._heading {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spacer-lg);
  }

  ._stepper {
    display: flex;
    align-items: center;
    gap: var(--spacer-base);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  ._step-button {
    display: flex;
    align-items: center;
    gap: var(--spacer-base);
    padding: 0;
    border: 0;
    background: none;
    color: $constructor-muted;
    font: inherit;
    font-size: 0.9375rem;
    line-height: 1.35;
    cursor: default;

    &:not(:disabled) {
      cursor: pointer;

      &:hover ._step-label {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }

    &:focus-visible {
      outline: 2px solid var(--gift-card-accent);
      outline-offset: 4px;
    }
  }

  ._step.-active ._step-button,
  ._step.-done ._step-button {
    color: $constructor-text;
    font-weight: var(--font-bold);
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

  ._intro {
    margin: calc(var(--spacer-xs) * -1) 0 0;
    color: $constructor-muted;
    text-align: center;
  }

  ._layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--spacer-xl);
    align-items: start;
  }

  // The card stays in view below the site header while the form scrolls; very short windows scroll it with the page.
  ._panel {
    position: sticky;
    top: calc(var(--site-header-height, 0px) + var(--spacer-sm));
    border: $constructor-border-width solid $constructor-border;
    border-radius: $constructor-card-radius;
    background: var(--c-white);

    @media (max-height: 569px) {
      position: static;
    }
  }

  ._content {
    min-width: 0;
  }

  ._next {
    @include constructor-action;
  }

  ._calculation {
    margin-top: var(--spacer-lg);
  }

  ._error {
    margin: 0;
    color: var(--widget-error-message-color, var(--c-danger-variant));
    text-align: center;
  }

  // The bar holds the value and the only primary action on desktop Amount and on every mobile step.
  ._bar {
    position: sticky;
    bottom: 0;
    z-index: 20;
    display: none;
    box-sizing: border-box;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacer-base);
    padding: var(--spacer-sm) 0;
    border-top: 1px solid $constructor-border;
    background: var(--c-white);

    // Only a bar floating over content casts a shadow; docked at the end of the form it keeps its top line.
    &.-floating {
      box-shadow: 0 -10px 12px -12px rgba(0, 0, 0, 0.15);
    }
  }

  &.-step2 ._bar {
    display: flex;
  }

  ._bar-value {
    display: flex;
    flex-direction: column;
    color: $constructor-muted;
    font-size: 0.875rem;

    strong {
      color: var(--gift-card-accent);
      font-size: 1.5rem;
      font-weight: var(--font-bold);
      line-height: 1.2;

      &.-unknown {
        color: $constructor-muted;
        font-size: 1rem;
        font-weight: var(--font-light);
        line-height: 1.5;
      }
    }
  }

  // Sits where the bar's own place ends, so the gap before and after it is moved to the far side.
  ._bar-sentinel {
    height: 1px;
    margin: calc(var(--constructor-gap) * -1) 0 var(--constructor-gap);
  }

  ._bar-end {
    display: flex;
    align-items: center;
    gap: var(--spacer-sm);
  }

  ._bar-note {
    color: $constructor-muted;
    font-size: 0.8125rem;
    text-align: center;
  }

  ._bar-action {
    @include constructor-action;

    min-width: 18rem;
    --button-padding: 0.875rem var(--spacer-lg);
  }

  @include for-mobile {
    ._constructor {
      padding: var(--spacer-lg) var(--spacer-base);
    }

    ._heading {
      align-items: stretch;
      gap: var(--spacer-lg);
    }

    ._stepper {
      justify-content: center;
      // Tighter than the old two-step row: with the base gap the three labels overflow a 360px phone's padding.
      gap: var(--spacer-xs);
    }

    ._step-button {
      gap: var(--spacer-xs);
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

    // The theme's phone heading size lets the title share a row with Back.
    // The heading's own bottom padding moves to the row, so Back centers on the title text instead of the padded box.
    ._title-row {
      display: flex;
      align-items: center;
      gap: var(--spacer-sm);
      padding-bottom: var(--spacer-xs);
    }

    ._back {
      flex: none;
      font-size: 0.875rem;
    }

    ._step-title {
      --heading-title-font-size: 1.375rem;
      --heading-padding: 0;

      flex: 1;
      min-width: 0;
    }

    &:not(.-step1) ._step-title {
      text-align: left;
    }

    ._intro {
      margin: calc(var(--spacer-xs) * -1) 0 0;
      font-size: 0.9375rem;
    }

    ._layout {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: var(--spacer-lg);
    }

    ._panel {
      position: static;
      border: 0;
    }

    ._calculation {
      margin-top: var(--spacer-lg);
    }

    ._bar {
      display: flex;
      gap: var(--spacer-sm);
      padding: 0 var(--spacer-base);
      margin: 0 calc(var(--spacer-base) * -1);
      height: 4.5rem;

      &.-floating {
        box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
      }
    }

    ._bar-value strong {
      font-size: 1.375rem;
    }

    ._bar-action {
      min-width: min(10.5rem, 50%);
      --button-padding: 0.8125rem;
    }
  }
}
</style>
