<template>
  <section class="constructor-upgrades">
    <SfHeading
      class="_question sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="$t('Make it extra special (optional)')"
    />

    <p class="_help">
      {{ help }}
    </p>

    <div
      class="_box _widget"
      :class="{ '-on': enabled }"
    >
      <label class="_switch-row">
        <input
          type="checkbox"
          role="switch"
          name="constructor-upgrades"
          class="_switch-input"
          :checked="enabled"
          @change="onToggle"
        >
        <span class="_switch" aria-hidden="true" />
        <span class="_switch-label">
          <span>{{ $t('Include the most popular upgrades') }}</span>
          <span class="_switch-price">{{ upgradePrice }}</span>
        </span>
      </label>

      <p class="_includes">
        {{ $t('Includes:') }}
      </p>

      <article
        v-for="upgrade in upgrades"
        :key="upgrade.sku"
        class="_upgrade"
      >
        <img
          v-if="upgrade.image"
          :src="upgrade.image"
          :alt="upgrade.name"
        >

        <div>
          <strong class="_upgrade-name">
            {{ upgrade.name }}
          </strong>

          <p class="_upgrade-description">
            {{ upgrade.description }}
          </p>
        </div>
      </article>
    </div>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import type { UpgradeOption } from './ConstructorSelection.vue';

export default defineComponent({
  name: 'ConstructorUpgradeGroup',
  components: { SfHeading },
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
    },
    help: {
      type: String,
      required: true
    }
  },
  setup (props, { emit }) {
    const i18n = useI18n();
    const preference = computed(() => props.upgrades[0]?.preference);
    const enabled = computed(() => props.value.includes(preference.value));
    const onToggle = (event: Event) => emit('input', (event.target as HTMLInputElement).checked
      ? [...props.value, preference.value]
      : props.value.filter(value => value !== preference.value));
    const upgradePrice = computed(() => i18n.t(
      props.quantity > 1 ? '+ {price} each' : '+ {price}', { price: props.amount }
    ).toString());
    return { upgradePrice, enabled, onToggle };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$upgrade-thumbnail-size: 4rem;
$upgrade-thumbnail-mobile-size: 3rem;

.constructor-upgrades {
  @include constructor-form;

  ._box {
    @include constructor-card;

    display: flex;
    flex-direction: column;
    gap: var(--spacer-base);
    padding: 1.25rem;
  }

  ._switch-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    cursor: pointer;
  }

  @include constructor-switch;

  ._switch-label {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacer-sm);
    color: $constructor-text;
    font-size: 1.0625rem;
    font-weight: var(--font-bold);
    line-height: 1.35;
  }

  ._switch-price {
    color: var(--gift-card-accent);
    white-space: nowrap;
  }

  ._includes {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.8125rem;
    font-weight: var(--font-bold);
  }

  ._upgrade {
    display: flex;
    align-items: center;
    gap: var(--spacer-base);

    img {
      flex: none;
      width: $upgrade-thumbnail-size;
      height: $upgrade-thumbnail-size;
      object-fit: cover;
      border-radius: $constructor-image-radius;
    }
  }

  ._upgrade-name {
    color: $constructor-text;
    font-size: 0.9375rem;
    font-weight: var(--font-bold);
    line-height: 1.35;
  }

  ._upgrade-description {
    margin: 0.25rem 0 0;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
    line-height: 1.35;
  }

  @include for-mobile {
    ._box {
      gap: 0.75rem;
      padding: 0.875rem;
      border-radius: 12px;
    }

    ._switch-label {
      font-size: 0.875rem;
    }

    ._upgrade {
      gap: 0.625rem;

      img {
        width: $upgrade-thumbnail-mobile-size;
        height: $upgrade-thumbnail-mobile-size;
      }
    }

    ._upgrade-name {
      font-size: 0.875rem;
    }
  }
}
</style>
