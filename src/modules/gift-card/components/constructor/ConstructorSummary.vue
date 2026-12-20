<template>
  <aside class="constructor-summary">
    <SfHeading
      class="_question sf-heading--left sf-heading--no-underline"
      :level="2"
      :title="title"
    />

    <slot name="preview" />

    <div class="_card">
      <SfHeading
        v-if="ratesStatus !== 'amount'"
        class="_card-title sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="cardTitle"
      />

      <div
        v-for="row in rows"
        :key="row.key"
        class="_row"
      >
        <span class="_row-label">
          {{ row.label }}

          <small v-if="row.detail">
            {{ row.detail }}
          </small>
        </span>

        <span class="_row-price">
          {{ row.amount }}
        </span>
      </div>

      <p v-if="ratesStatus === 'failed'" class="_alert" role="alert">
        {{ $t("Shipping rates couldn't be loaded. Please try again.") }}
      </p>
      <p v-if="ratesStatus === 'unavailable'" class="_alert" role="alert">
        {{ $t("Sorry, we currently don't ship to {country}.", { country }) }}
      </p>

      <div class="_value" :class="{ '-ruled': ratesStatus !== 'amount' }">
        <span>{{ $t('Gift card value') }}</span>
        <strong class="_value-amount">{{ amount || '—' }}</strong>
      </div>

      <p class="_explanation">
        {{ explanation }}
      </p>

      <SfButton
        type="button"
        class="_next sf-button--full-width"
        data-next
        @click="$emit('next')"
      >
        {{ $t('Next: Personalize') }}
      </SfButton>

      <p class="_reassurance">
        {{ arrivalNote }}
      </p>
    </div>
  </aside>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { SfButton, SfHeading } from '@storefront-ui/vue';

export interface SummaryRow {
  key: string;
  label: string;
  amount: string;
  detail?: string;
}

export default defineComponent({
  name: 'ConstructorSummary',
  components: { SfButton, SfHeading },
  props: {
    ratesStatus: { type: String, required: true },
    title: { type: String, required: true },
    cardTitle: { type: String, required: true },
    arrivalNote: { type: String, required: true },
    country: { type: String, required: true },
    rows: {
      type: Array as PropType<SummaryRow[]>,
      required: true
    },
    explanation: {
      type: String,
      required: true
    },
    amount: {
      type: String,
      default: ''
    }
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.constructor-summary {
  @include constructor-form;
  @include constructor-card;

  display: flex;
  flex-direction: column;
  gap: var(--spacer-base);
  padding: 1.25rem;

  ._question {
    --heading-title-font-size: 1.125rem;

    @include for-mobile {
      --heading-title-font-size: 1rem;
      --heading-title-color: var(--gift-card-accent);
    }
  }

  ._card {
    display: flex;
    flex-direction: column;
    gap: var(--spacer-base);
  }

  ._card-title {
    --heading-title-font-size: 1rem;
    --heading-title-font-weight: var(--font-bold);
    --heading-title-color: #{$constructor-text};
    --heading-title-margin: 0;
  }

  ._row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--spacer-sm);
    font-size: 0.875rem;
    line-height: 1.35;
  }

  ._row-label {
    color: $constructor-muted;
    font-weight: var(--font-light);

    small {
      display: block;
      margin-top: 0.125rem;
      font-size: 0.8125rem;
    }
  }

  ._row-price {
    color: $constructor-text;
    font-weight: var(--font-bold);
    white-space: nowrap;
  }

  ._alert {
    margin: 0;
    color: var(--widget-error-message-color, var(--c-danger-variant));
    font-size: 0.875rem;
  }

  ._value {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--spacer-sm);
    color: $constructor-text;
    font-size: 1.0625rem;
    font-weight: var(--font-bold);
    line-height: 1.35;

    &.-ruled {
      padding-top: var(--spacer-base);
      border-top: $constructor-border-width solid $constructor-border;
    }
  }

  ._value-amount {
    color: var(--gift-card-accent);
    font-size: 1.75rem;
    white-space: nowrap;
  }

  ._explanation,
  ._reassurance {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.875rem;
    line-height: 1.35;
  }

  ._reassurance {
    text-align: center;
  }

  ._next {
    @include constructor-action;
  }

  @include for-mobile {
    gap: 0.75rem;
    padding: var(--spacer-base);

    ._card {
      gap: 0.75rem;
    }

    ._card-title {
      --heading-title-font-size: 0.875rem;
    }

    ._value {
      font-size: 0.875rem;

      &.-ruled {
        padding-top: 0;
        border-top: 0;
      }
    }

    ._value-amount {
      font-size: 1.375rem;
    }

    ._explanation,
    ._reassurance {
      font-size: 0.8125rem;
    }
  }
}
</style>
