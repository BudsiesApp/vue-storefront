<template>
  <div class="constructor-mini-summary">
    <div class="_recap">
      <strong>{{ label }}</strong>

      <SfButton
        type="button"
        class="_edit sf-button--pure"
        data-edit
        @click="$emit('edit')"
      >
        {{ $t('Edit amount') }}
      </SfButton>
    </div>

    <details
      v-if="rows.length"
      class="_estimate"
      :open="open"
      @toggle="$emit('toggle', $event.target.open)"
    >
      <summary class="_estimate-summary">
        <span class="_estimate-copy">
          <b>{{ recap }}</b>
          <span>{{ chargesNote }}</span>
        </span>
        <span class="_more">{{ $t('Details') }}</span>
      </summary>

      <div class="_rows">
        <div
          v-for="row in rows"
          :key="row.key"
          class="_row"
        >
          <span class="_row-label">{{ row.label }}</span>
          <span class="_row-price">{{ row.amount }}</span>
        </div>
        <p v-if="roundingNote" class="_note">
          {{ roundingNote }}
        </p>
      </div>
    </details>
    <p v-else class="_plain">
      {{ recap }}
    </p>

    <p v-if="amountOnlyNote" class="_only">
      {{ amountOnlyNote }}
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
import { defineComponent, PropType } from 'vue';
import { SfButton } from '@storefront-ui/vue';
import type { SummaryRow } from './ConstructorSummary.vue';

export default defineComponent({
  name: 'ConstructorMiniSummary',
  components: { SfButton },
  props: {
    label: { type: String, required: true },
    recap: { type: String, required: true },
    amount: { type: String, required: true },
    balance: { type: String, required: true },
    /** The calculation behind a product estimate; empty for preset and custom amounts. */
    rows: { type: Array as PropType<SummaryRow[]>, default: () => [] },
    chargesNote: { type: String, default: '' },
    roundingNote: { type: String, default: '' },
    amountOnlyNote: { type: String, default: '' },
    open: { type: Boolean, default: false }
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.constructor-mini-summary {
  @include constructor-form;
  @include constructor-card;

  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 2rem;
  padding: 1.25rem;
  color: $constructor-text;

  ._recap {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--spacer-sm);
    font-size: 0.9375rem;
  }

  ._edit {
    display: inline-flex;
    color: var(--gift-card-accent);
    font: inherit;
    font-weight: var(--font-bold);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  ._plain,
  ._only,
  ._balance {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
    line-height: 1.35;
  }

  ._only {
    padding: 0.625rem 0.75rem;
    border-radius: $constructor-card-radius;
    background: $constructor-image-background;
  }

  ._estimate-summary {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    list-style: none;
    cursor: pointer;

    &::-webkit-details-marker {
      display: none;
    }
  }

  ._estimate-copy {
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-size: 0.875rem;

    span {
      color: $constructor-muted;
    }
  }

  ._more {
    margin-left: auto;
    color: var(--gift-card-accent);
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    white-space: nowrap;

    &::after {
      content: ' ▾';
    }
  }

  ._estimate[open] ._more::after {
    content: ' ▴';
  }

  ._rows {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 0.875rem;
  }

  ._row {
    display: flex;
    justify-content: space-between;
    gap: var(--spacer-sm);
    font-size: 0.875rem;
  }

  ._row-label {
    color: $constructor-muted;
  }

  ._row-price {
    font-weight: var(--font-bold);
    white-space: nowrap;
  }

  ._note {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.875rem;
  }

  ._value {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: var(--font-bold);
    line-height: 1.35;
  }

  ._value-amount {
    color: var(--gift-card-accent);
    font-size: 1.75rem;
  }

  @include for-mobile {
    margin-bottom: 0;
    padding: 0;
    border: 0;

    ._value-amount {
      font-size: 1.375rem;
    }
  }
}
</style>
