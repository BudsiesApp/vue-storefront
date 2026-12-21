<template>
  <div class="constructor-designs">
    <SfHeading
      id="constructor-design-label"
      class="_question sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="$t('Choose a design')"
    />

    <div v-if="memorialEnabled" class="_memorial">
      <label class="_check">
        <input
          v-model="memorialChecked"
          type="checkbox"
          name="constructor-memorial"
          class="_check-input"
          aria-describedby="constructor-memorial-help"
        >
        <span class="_check-box" aria-hidden="true" />
        {{ $t('Show memorial-friendly designs first') }}
      </label>
      <p id="constructor-memorial-help" class="_help">
        {{ $t('We’ll also show relevant memorial upgrades.') }}
      </p>
    </div>

    <div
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
              :src="thumbnail(design)"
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
import { computed, defineComponent, PropType } from 'vue';
import { SfHeading, SfRadio } from '@storefront-ui/vue';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';
import { designThumbnail, designThumbnailAspectRatio } from '../../helpers/design-images';
import { adaptGiftCardImage } from '../../helpers/amasty-contract';

type ConstructorTemplate = ReturnType<typeof adaptGiftCardImage>;

export default defineComponent({
  name: 'ConstructorDesigns',
  components: { SfHeading, SfRadio, BaseImage },
  props: {
    value: {
      type: Number,
      default: undefined
    },
    designs: {
      type: Array as PropType<ConstructorTemplate[]>,
      required: true
    },
    memorialEnabled: { type: Boolean, default: false },
    memorial: { type: Boolean, default: false }
  },
  setup (props, { emit }) {
    return {
      thumbnail: designThumbnail,
      thumbnailAspectRatio: designThumbnailAspectRatio,
      memorialChecked: computed({
        get: () => props.memorial,
        set: (checked: boolean) => emit('update:memorial', checked)
      })
    };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$design-width: 8rem;
$design-mobile-columns: 4;
$check-size: 1.375rem;

.constructor-designs {
  @include constructor-form;

  display: flex;
  flex-direction: column;
  gap: 1.25rem;

  ._memorial {
    ._help {
      margin: 0.25rem 0 0 calc(#{$check-size} + 0.625rem);
    }
  }

  ._check {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.625rem;
    color: $constructor-text;
    font-weight: var(--font-bold);
    line-height: 1.35;
    cursor: pointer;
  }

  ._check-input {
    position: absolute;
    width: $check-size;
    height: $check-size;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  ._check-box {
    display: grid;
    flex: none;
    place-content: center;
    width: $check-size;
    height: $check-size;
    border: 1px solid $constructor-control-border;
    border-radius: 4px;
    background: var(--c-white);
    color: var(--c-white);
    font-size: 0.875rem;
    line-height: 1;
  }

  ._check-input:checked + ._check-box {
    border-color: var(--gift-card-accent);
    background: var(--gift-card-accent);

    &::after {
      content: '✓';
    }
  }

  ._check-input:focus-visible + ._check-box {
    outline: 2px solid var(--gift-card-accent);
    outline-offset: 2px;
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
    gap: var(--spacer-sm);

    ._designs {
      grid-template-columns: repeat($design-mobile-columns, minmax(0, 1fr));
      gap: var(--spacer-sm) var(--spacer-xs);
    }

    ._design {
      font-size: 0.8125rem;
    }
  }
}
</style>
