<template>
  <div class="constructor-mini-summary">
    <p class="_recap">
      <span>
        <strong>{{ label }}</strong>
        <span class="_title">{{ recap }}</span>
      </span>

      <SfButton
        type="button"
        class="_edit sf-button--pure"
        data-edit
        @click="$emit('edit')"
      >
        {{ $t('Edit') }}
      </SfButton>
    </p>

    <div class="_value">
      <span>{{ $t('Gift card value') }}</span>
      <strong class="_value-amount">{{ amount }}</strong>
    </div>

    <p class="_balance">
      {{ balance }}
    </p>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfButton } from '@storefront-ui/vue';

export default defineComponent({
  name: 'ConstructorMiniSummary',
  components: { SfButton },
  props: {
    label: {
      type: String,
      required: true
    },
    recap: {
      type: String,
      required: true
    },
    amount: {
      type: String,
      required: true
    },
    balance: {
      type: String,
      required: true
    }
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.constructor-mini-summary {
  @include constructor-form;

  display: flex;
  flex-direction: column;
  gap: 1.125rem;
  padding-top: 1.125rem;
  border-top: $constructor-border-width solid $constructor-border;

  ._recap {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--spacer-sm);
    margin: 0;
    color: $constructor-text;
    font-size: 0.9375rem;
    font-weight: var(--font-light);

    strong {
      font-weight: var(--font-bold);
    }
  }

  ._edit {
    display: inline-flex;
    color: var(--gift-card-accent);
    font: inherit;
    font-weight: var(--font-bold);
  }

  ._value {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: $constructor-text;
    font-weight: var(--font-bold);
    line-height: 1.35;
  }

  ._value-amount {
    color: var(--gift-card-accent);
    font-size: 1.75rem;
  }

  ._balance {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
    line-height: 1.35;
  }

  @include for-mobile {
    gap: var(--spacer-base);
    padding-top: 0;
    border-top: 0;

    ._value {
      font-size: 0.875rem;
    }

    ._value-amount {
      font-size: 1.375rem;
    }
  }
}
</style>
