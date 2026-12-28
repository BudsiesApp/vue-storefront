<template>
  <SfModal :visible="visible" class="constructor-card-zoom" @close="$emit('close')">
    <div class="_zoom-body">
      <SfHeading
        class="_question sf-heading--left sf-heading--no-underline"
        :level="2"
        :title="$t('Your gift card')"
      />

      <!-- The modal locks page scrolling on iOS by cancelling touch moves; this pane scrolls itself, so its touches must not reach that lock. -->
      <div class="_pane" tabindex="0" :aria-label="$t('Zoomable gift card').toString()" @touchmove.stop>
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
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { SfButton, SfHeading, SfModal } from '@storefront-ui/vue';
import ConstructorPreview from './ConstructorPreview.vue';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';

type ConstructorTemplate = ReturnType<typeof adaptGiftCardImage>;

export default defineComponent({
  name: 'ConstructorCardZoom',
  components: { SfButton, SfHeading, SfModal, ConstructorPreview },
  props: {
    visible: { type: Boolean, required: true },
    template: {
      type: Object as PropType<ConstructorTemplate>,
      default: undefined
    },
    recipient: { type: String, required: true },
    sender: { type: String, required: true },
    message: { type: String, required: true },
    balance: { type: Number, default: undefined }
  },
  setup (props) {
    const zoom = ref(1);
    watch(() => props.visible, visible => {
      if (visible) zoom.value = 1;
    });
    return { zoom };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

// Below 1024px the modal fills the screen, so the card pane takes the height under the heading.
.constructor-card-zoom {
  @include constructor-form;

  ._zoom-body {
    display: flex;
    flex-direction: column;
    gap: var(--spacer-sm);
    width: 100%;
  }

  ._pane {
    max-height: calc(100vh - 14rem);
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
    gap: var(--spacer-xs);

    output {
      min-width: 3.5rem;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
  }

  @include for-desktop {
    --modal-width: min(50rem, 94vw);

    ._pane {
      max-height: 62vh;
    }
  }
}
</style>
