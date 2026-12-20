<template>
  <section class="constructor-upgrades">
    <SfHeading
      class="_question sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="$t('Make it extra special (optional)')"
    />

    <p class="_help">
      {{ $t('We’ll add the cost to your gift card. Your friend gets to choose the upgrades when they order.') }}
    </p>

    <div class="_box _widget">
      <label v-if="upgrades.length > 1" class="_switch-row _popular">
        <span class="_copy">
          <strong id="constructor-popular-title">{{ $t('Add our most popular upgrades') }}</strong>
          <span id="constructor-popular-count" class="_count" aria-live="polite">
            {{ $t('{selected} of {total} selected', { selected: selectedCount, total: upgrades.length }) }}
          </span>
        </span>
        <span id="constructor-popular-price" class="_full-price">{{ $t('Full set: {price} per plush', { price: amount }) }}</span>
        <input
          v-model="allSelected"
          type="checkbox"
          role="switch"
          name="constructor-popular"
          aria-labelledby="constructor-popular-title"
          aria-describedby="constructor-popular-count constructor-popular-price"
          class="_switch-input"
        >
        <span class="_switch" aria-hidden="true" />
      </label>

      <label
        v-for="upgrade in upgrades"
        :key="upgrade.sku"
        class="_switch-row _upgrade"
      >
        <BaseImage
          v-if="upgrade.image"
          class="_upgrade-image"
          :src="upgrade.image"
          :alt="upgrade.name"
          :aspect-ratio="1"
          object-fit="cover"
        />

        <span class="_copy">
          <strong class="_upgrade-name">{{ upgrade.name }}</strong>
          <span :id="`description-${upgrade.sku}`" class="_upgrade-description">{{ upgrade.description }}</span>
        </span>
        <span :id="`price-${upgrade.sku}`" class="_switch-price">{{ $t(quantity > 1 ? '+ {price} each' : '+ {price}', { price: upgrade.price }) }}</span>
        <input
          v-model="selected"
          type="checkbox"
          role="switch"
          name="constructor-upgrades"
          :aria-label="upgrade.name"
          :aria-describedby="`price-${upgrade.sku} description-${upgrade.sku}`"
          :value="upgrade.preference"
          class="_switch-input"
        >
        <span class="_switch" aria-hidden="true" />
      </label>
    </div>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';
import type { UpgradeOption } from './ConstructorSelection.vue';

export default defineComponent({
  name: 'ConstructorUpgrades',
  components: { SfHeading, BaseImage },
  props: {
    value: {
      type: Array as PropType<string[]>,
      required: true
    },
    quantity: {
      type: Number,
      required: true
    },
    upgrades: {
      type: Array as PropType<UpgradeOption[]>,
      required: true
    },
    amount: {
      type: String,
      required: true
    }
  },
  setup (props, { emit }) {
    const selected = computed({
      get: () => props.value,
      set: (value: string[]) => emit('input', value)
    });
    const selectedCount = computed(() => props.upgrades.filter(option => props.value.includes(option.preference)).length);
    const allSelected = computed({
      get: () => selectedCount.value === props.upgrades.length,
      set: (checked: boolean) => {
        selected.value = checked ? [...new Set([...props.value, ...props.upgrades.map(option => option.preference)])] : [];
      }
    });
    return { selected, selectedCount, allSelected };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$upgrade-thumbnail-size: 4rem;
$upgrade-thumbnail-mobile-size: 3rem;
$switch-width: 3.25rem;
$switch-height: 1.75rem;
$switch-mobile-width: 2.75rem;
$switch-mobile-height: 1.5rem;
$switch-off: $constructor-border;

.constructor-upgrades {
  @include constructor-form;

  ._box {
    @include constructor-card;

    overflow: hidden;
  }

  ._switch-row {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    grid-template-areas: 'image copy price switch';
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    color: $constructor-text;
    font-size: 0.9375rem;
    line-height: 1.35;
    cursor: pointer;

    & + ._switch-row {
      border-top: 1px solid $constructor-divider-light;
    }
  }

  ._popular {
    grid-template-columns: minmax(0, 1fr) auto auto;
    grid-template-areas: 'copy price switch';
    background: #eaf7fc;
    font-size: 1rem;
  }

  ._copy {
    grid-area: copy;

    strong {
      font-weight: var(--font-bold);
    }
  }

  ._upgrade-image {
    grid-area: image;
    width: $upgrade-thumbnail-size;
    overflow: hidden;
    border-radius: $constructor-image-radius;
  }

  ._count,
  ._upgrade-description {
    display: block;
    margin-top: 0.25rem;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
  }

  ._full-price,
  ._switch-price {
    grid-area: price;
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    color: var(--gift-card-accent);
  }

  ._switch-price {
    white-space: nowrap;
  }

  ._switch-input {
    grid-area: switch;
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }

  ._switch {
    grid-area: switch;
    position: relative;
    width: $switch-width;
    height: $switch-height;
    border-radius: $switch-height;
    background: $switch-off;
    transition: background-color 0.2s;

    &::after {
      position: absolute;
      top: 0.1875rem;
      left: 0.1875rem;
      width: calc(#{$switch-height} - 0.375rem);
      height: calc(#{$switch-height} - 0.375rem);
      border-radius: 50%;
      background: var(--c-white);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
      content: '';
      transition: transform 0.2s;
    }
  }

  ._switch-input:checked + ._switch {
    background: var(--gift-card-accent);

    &::after {
      transform: translateX(calc(#{$switch-width} - #{$switch-height}));
    }
  }

  ._switch-input:focus-visible + ._switch {
    outline: 2px solid var(--gift-card-accent);
    outline-offset: 2px;
  }

  @include for-mobile {
    ._switch-row {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: 'image copy switch' 'image price switch';
      gap: 0.25rem 0.625rem;
      padding: 0.875rem;
    }

    ._popular {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas: 'copy switch' 'price switch';
    }

    ._upgrade-image {
      width: $upgrade-thumbnail-mobile-size;
    }

    ._switch {
      width: $switch-mobile-width;
      height: $switch-mobile-height;

      &::after {
        width: calc(#{$switch-mobile-height} - 0.375rem);
        height: calc(#{$switch-mobile-height} - 0.375rem);
      }
    }

    ._switch-input:checked + ._switch::after {
      transform: translateX(calc(#{$switch-mobile-width} - #{$switch-mobile-height}));
    }
  }
}
</style>
