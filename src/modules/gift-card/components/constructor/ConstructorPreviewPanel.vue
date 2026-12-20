<template>
  <div class="constructor-preview-panel">
    <SfHeading
      class="_question sf-heading--left sf-heading--no-underline"
      :level="2"
      :title="$t('Live card preview')"
    />

    <constructor-preview
      v-if="template && balance !== undefined"
      :template="template"
      :recipient="recipient"
      :sender="sender"
      :message="message"
      :balance="balance"
    />

    <SfHeading
      v-if="showDesigns"
      id="constructor-design-label"
      class="_question _designs-title sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="$t('Choose a design')"
    />

    <div
      v-if="showDesigns"
      class="_designs"
      role="group"
      aria-labelledby="constructor-design-label"
    >
      <SfRadio
        v-for="design in designs"
        :key="design.id"
        :selected="String(value)"
        :value="String(design.id)"
        name="design"
        class="_design-option"
        @input="$emit('input', Number($event))"
        @click.native="$emit('input', design.id)"
        @keyup.native.space="$emit('input', design.id)"
      >
        <template #label>
          <div class="_design">
            <BaseImage
              class="_design-image"
              :src="thumbnail(design, thumbnailHeight)"
              :aspect-ratio="thumbnailAspectRatio(design)"
              :lazy="false"
              alt=""
            />

            <span class="_design-title">
              {{ design.title }}
            </span>
          </div>
        </template>
      </SfRadio>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { SfHeading, SfRadio } from '@storefront-ui/vue';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';
import ConstructorPreview from './ConstructorPreview.vue';
import { designThumbnail, designThumbnailAspectRatio } from '../../helpers/design-images';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';

type ConstructorTemplate = ReturnType<typeof adaptGiftCardImage>;

export default defineComponent({
  name: 'ConstructorPreviewPanel',
  components: { SfHeading, SfRadio, BaseImage, ConstructorPreview },
  props: {
    showDesigns: { type: Boolean, default: true },
    /** Fixed height of the design thumbnails; proportional to each design where absent. */
    thumbnailHeight: { type: Number, default: undefined },
    value: {
      type: Number,
      default: undefined
    },
    template: {
      type: Object as PropType<ConstructorTemplate>,
      default: undefined
    },
    designs: {
      type: Array as PropType<ConstructorTemplate[]>,
      required: true
    },
    recipient: {
      type: String,
      required: true
    },
    sender: {
      type: String,
      required: true
    },
    message: {
      type: String,
      required: true
    },
    balance: {
      type: Number,
      default: undefined
    }
  },
  setup (props) {
    return {
      thumbnail: designThumbnail,
      thumbnailAspectRatio: (design: ConstructorTemplate) => designThumbnailAspectRatio(design, props.thumbnailHeight)
    };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$design-width: 8rem;
$design-mobile-columns: 4;

.constructor-preview-panel {
  @include constructor-form;

  display: flex;
  flex-direction: column;
  gap: 1.25rem;

  ._designs-title {
    margin-top: 0;
  }

  ._designs {
    display: grid;
    grid-template-columns: repeat(auto-fill, #{$design-width});
    gap: var(--spacer-base);
  }

  ._design-option {
    --radio-container-padding: 0;
    --radio-content-margin: 0;
    --radio-container-align-items: flex-start;
    --radio-background: transparent;

    ::v-deep .sf-radio__checkmark {
      display: none;
    }

    ::v-deep .sf-radio__container {
      cursor: pointer;
    }

    // A pointer click focuses the radio too; only keyboard focus gets the ring.
    &:has(input:focus-visible) ._design-image {
      outline: 2px solid var(--gift-card-accent);
      outline-offset: 5px;
    }
  }

  ._design {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
    line-height: 1.25;
    text-align: center;
    overflow-wrap: anywhere;

    // The border is a shadow so that selecting a design never changes the image's size.
    ._design-image {
      display: block;
      width: 100%;
      overflow: hidden;
      box-shadow: 0 0 0 1px $constructor-border;
      border-radius: $constructor-image-radius;
    }
  }

  ._design-option.sf-radio--is-active ._design {
    color: $constructor-text;
    font-weight: var(--font-bold);

    ._design-image {
      box-shadow: 0 0 0 3px var(--gift-card-accent);
    }
  }

  @include for-mobile {
    gap: var(--spacer-xs);

    ._designs {
      grid-template-columns: repeat($design-mobile-columns, minmax(0, 1fr));
      gap: var(--spacer-sm) var(--spacer-xs);
      margin-top: 0;
    }

    ._designs-title {
      margin-top: var(--spacer-base);
    }

    ._design {
      font-size: 0.8125rem;
    }
  }
}
</style>
