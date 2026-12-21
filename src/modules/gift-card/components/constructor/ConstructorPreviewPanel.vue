<template>
  <aside
    class="constructor-preview-panel"
    :class="`-step${step}`"
    :aria-label="$t('Your gift card').toString()"
  >
    <SfHeading
      class="_title _question sf-heading--left sf-heading--no-underline"
      :level="2"
      :title="$t('Your gift card')"
    />

    <div class="_block">
      <div
        v-if="template"
        class="_card"
        role="button"
        tabindex="0"
        :aria-label="$t('View larger card').toString()"
        @click="openZoom"
        @keydown.enter.prevent="openZoom"
        @keydown.space.prevent="openZoom"
      >
        <constructor-preview
          :template="template"
          :recipient="recipient"
          :sender="sender"
          :message="message"
          :balance="balance"
        />
      </div>

      <div class="_info">
        <strong class="_for">{{ forLabel }}</strong>
        <strong class="_value" :class="{ '-unknown': !valueText }">{{ valueText || '—' }}</strong>
      </div>

      <div class="_links">
        <SfButton type="button" class="_link sf-button--pure" data-view-larger @click="openZoom">
          {{ $t('View larger') }}
        </SfButton>
        <SfButton
          v-if="step > 1"
          type="button"
          class="_link sf-button--pure"
          data-edit-card
          @click="$emit('edit')"
        >
          {{ $t('Edit card') }}
        </SfButton>
        <SfButton
          v-if="guideLink"
          type="button"
          class="_link sf-button--pure"
          data-print-guide
          @click="$emit('show-guide')"
        >
          {{ $t('How to print your card') }}
        </SfButton>
      </div>
    </div>

    <div v-if="step === 1" class="_print-note">
      <strong>{{ $t('Send it by email or print it to give in person.') }}</strong>
      <SfButton type="button" class="_link sf-button--pure" data-print-guide @click="$emit('show-guide')">
        {{ $t('How to print your card') }}
      </SfButton>
    </div>

    <SfModal :visible="zoomed" class="_zoom" @close="closeZoom">
      <div class="_zoom-body">
        <SfHeading
          class="_question sf-heading--left sf-heading--no-underline"
          :level="2"
          :title="$t('Your gift card')"
        />
        <div class="_pane" tabindex="0" :aria-label="$t('Zoomable gift card').toString()">
          <div class="_canvas" :style="{ width: `${zoom * 100}%` }">
            <constructor-preview
              v-if="template"
              :template="template"
              :recipient="recipient"
              :sender="sender"
              :message="message"
              :balance="balance"
            />
          </div>
        </div>
        <div class="_zoom-bar">
          <SfButton type="button" class="sf-button--outline" :disabled="zoom <= 1" :aria-label="$t('Zoom out').toString()" @click="zoom -= 0.5">
            −
          </SfButton>
          <output>{{ Math.round(zoom * 100) }}%</output>
          <SfButton type="button" class="sf-button--outline" :disabled="zoom >= 4" :aria-label="$t('Zoom in').toString()" @click="zoom += 0.5">
            +
          </SfButton>
          <SfButton type="button" class="sf-button--outline" :disabled="zoom === 1" @click="zoom = 1">
            {{ $t('Fit') }}
          </SfButton>
        </div>
      </div>
    </SfModal>
  </aside>
</template>

<script lang="ts">
import { defineComponent, nextTick, PropType, ref } from 'vue';
import { SfButton, SfHeading, SfModal } from '@storefront-ui/vue';
import ConstructorPreview from './ConstructorPreview.vue';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';

type ConstructorTemplate = ReturnType<typeof adaptGiftCardImage>;

export default defineComponent({
  name: 'ConstructorPreviewPanel',
  components: { SfButton, SfHeading, SfModal, ConstructorPreview },
  props: {
    step: { type: Number, required: true },
    template: {
      type: Object as PropType<ConstructorTemplate>,
      default: undefined
    },
    recipient: { type: String, required: true },
    sender: { type: String, required: true },
    message: { type: String, required: true },
    balance: { type: Number, default: undefined },
    /** The value as displayed, empty while unknown. */
    valueText: { type: String, default: '' },
    forLabel: { type: String, required: true },
    /** Whether the single printing guide link belongs among the card's links. */
    guideLink: { type: Boolean, default: false }
  },
  setup () {
    const zoomed = ref(false);
    const zoom = ref(1);
    let opener: HTMLElement | null = null;
    const openZoom = () => {
      opener = document.activeElement as HTMLElement | null;
      zoom.value = 1;
      zoomed.value = true;
    };
    const closeZoom = async () => {
      zoomed.value = false;
      await nextTick();
      opener?.focus({ preventScroll: true });
    };
    return { zoomed, zoom, openZoom, closeZoom };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

// The standard 3:2 template's proportions, to size the card from the window height.
$card-ratio: calc(580 / 387);

.constructor-preview-panel {
  @include constructor-form;

  --panel-chrome: 7.25rem;

  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem;

  &.-step1 {
    --panel-chrome: 12.5rem;
  }

  ._title {
    --heading-title-font-size: 1.125rem;
  }

  ._block {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  // The card shrinks, keeping its proportions, only when the panel would not fit between the site header and the bar.
  ._card {
    width: 100%;
    max-width: max(15rem, calc((100vh - var(--site-header-height, 0px) - var(--amount-bar-height, 0px) - 2rem - var(--panel-chrome)) * #{$card-ratio}));
    margin-inline: auto;
    cursor: zoom-in;

    &:focus-visible {
      outline: 2px solid var(--gift-card-accent);
      outline-offset: 3px;
    }
  }

  // Too short for the card beside the form: the panel scrolls with the page at full size.
  @media (max-height: 569px) {
    ._card {
      max-width: none;
    }
  }

  ._info {
    display: none;
  }

  ._links {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.25rem 1.5rem;
  }

  ._link {
    display: inline-flex;
    color: var(--gift-card-accent);
    font: inherit;
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  ._print-note {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.125rem;
    padding: 0.75rem 1rem;
    border-radius: $constructor-card-radius;
    background: $constructor-selected-background;
    font-size: 0.875rem;
    text-align: center;
  }

  ._zoom-body {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: min(47.25rem, 86vw);
  }

  ._pane {
    max-height: 62vh;
    overflow: auto;
    border-radius: $constructor-image-radius;
    background: $constructor-image-background;
    overscroll-behavior: contain;
  }

  ._canvas {
    margin: auto;
  }

  ._zoom-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;

    output {
      min-width: 3.5rem;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
  }

  @include for-mobile {
    padding: 0;
    gap: var(--spacer-sm);

    ._title {
      display: none;
    }

    ._card {
      max-width: none;
    }

    // Compact card beside the buyer's value and links while products and the calculation are on screen.
    &.-step2 ._block {
      display: grid;
      grid-template-columns: 31% minmax(0, 1fr);
      grid-template-areas: 'card info' 'card links';
      align-items: center;
      gap: 0.125rem 0.9375rem;
    }

    &.-step2 ._card {
      grid-area: card;
    }

    &.-step2 ._info {
      grid-area: info;
      display: flex;
      flex-direction: column;
      align-self: end;
      gap: 0.125rem;
      font-size: 0.875rem;

      ._for {
        font-size: 1rem;
      }

      ._value {
        color: var(--gift-card-accent);
        font-size: 1.125rem;

        &.-unknown {
          color: $constructor-muted;
          font-weight: var(--font-light);
        }
      }
    }

    &.-step2 ._links {
      grid-area: links;
      align-self: start;
      justify-content: flex-start;
      gap: 0.25rem 1rem;
    }
  }
}
</style>
