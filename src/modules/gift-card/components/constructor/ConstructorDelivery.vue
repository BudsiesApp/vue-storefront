<template>
  <div class="constructor-delivery">
    <SfHeading
      id="constructor-delivery-label"
      class="_question sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="heading"
    />

    <div
      class="_options"
      role="radiogroup"
      aria-labelledby="constructor-delivery-label"
    >
      <SfRadio
        :selected="delivery"
        value="now"
        name="delivery"
        class="_option"
        @input="delivery = $event"
      >
        <template #label>
          <span class="_name">{{ $t('Right after checkout') }}</span>
        </template>
      </SfRadio>

      <SfRadio
        v-if="timezoneOptions.length && christmasAvailable"
        :selected="delivery"
        value="christmas"
        name="delivery"
        class="_option"
        @input="delivery = $event"
      >
        <template #label>
          <span class="_name">{{ $t('Christmas morning (Dec 25, {time})', { time: deliveryTime }) }}</span>
        </template>
      </SfRadio>

      <SfRadio v-if="timezoneOptions.length" :selected="delivery" value="date" name="delivery" class="_option" @input="delivery = $event">
        <template #label>
          <span class="_name">{{ $t('Pick a date (sends at {time})', { time: deliveryTime }) }}</span>
        </template>
      </SfRadio>
    </div>
    <p v-if="christmasError" class="_alert" role="alert">
      {{ $t('Christmas delivery is no longer available. Please choose another delivery option.') }}
    </p>

    <validation-provider v-if="value.delivery === 'date'" v-slot="{ errors }" slim rules="required" :name="$t('Delivery date')">
      <label class="_detail">
        <span class="_field-label">{{ $t('Delivery date') }}</span>
        <SfInput
          v-model="deliveryDate"
          type="date"
          :min="today"
          :required="true"
          :valid="!(errors.length || dateError)"
          :error-message="errors[0] || (dateError ? $t('Choose a valid date from today onward.') : '')"
        />
      </label>
    </validation-provider>

    <validation-provider
      v-if="value.delivery !== 'now'"
      v-slot="{ errors }"
      slim
      rules="required"
      :name="$t('Recipient time zone')"
    >
      <div class="_detail">
        <label id="constructor-timezone-label" class="_field-label">
          {{ timezoneLabel }}
        </label>

        <SfSelect
          v-model="timezone"
          name="constructor-timezone"
          :label="$t('Select their time zone')"
          label-id="constructor-timezone-label"
          class="_timezone sf-select--underlined"
          :required="true"
          :valid="!errors.length"
          :error-message="errors[0]"
          :should-lock-scroll-on-open="isMobile"
          @click.native.capture="revealOpenSelectList"
          @keydown.native.enter.capture="revealOpenSelectList"
          @keydown.native.space.capture="revealOpenSelectList"
        >
          <SfSelectOption
            v-for="zone in timezoneOptions"
            :key="zone.value"
            :value="zone.value"
          >
            {{ zone.label }}
          </SfSelectOption>
        </SfSelect>

        <p class="_help">
          {{ timezoneHelp }}
        </p>
      </div>
    </validation-provider>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue';
import { ValidationProvider } from 'vee-validate';
import { SfHeading, SfInput, SfRadio, SfSelect } from '@storefront-ui/vue';
import { useMobileObserver } from 'src/modules/shared';
import { ConstructorTimezoneOption, constructorToday } from '../../helpers/constructor-timezones';
import type { CardPersonalization } from './ConstructorFields.vue';
import { revealOpenSelectList } from '../../helpers/reveal-select-list';

export default defineComponent({
  name: 'ConstructorDelivery',
  components: { SfHeading, SfInput, SfRadio, SfSelect, ValidationProvider },
  props: {
    value: {
      type: Object as PropType<CardPersonalization>,
      required: true
    },
    timezoneOptions: {
      type: Array as PropType<ConstructorTimezoneOption[]>,
      required: true
    },
    christmasAvailable: {
      type: Boolean,
      default: true
    },
    dateError: { type: Boolean, default: false },
    christmasError: { type: Boolean, default: false },
    deliveryTime: {
      type: String,
      required: true
    },
    heading: { type: String, required: true },
    timezoneLabel: { type: String, required: true },
    timezoneHelp: { type: String, required: true }
  },
  setup (props, { emit }) {
    const { isMobile } = useMobileObserver();
    const delivery = computed({
      get: () => props.value.delivery,
      set: (value: string) => emit('input', { ...props.value, delivery: value })
    });
    const deliveryDate = computed({
      get: () => props.value.deliveryDate,
      set: (value: string) => emit('input', { ...props.value, deliveryDate: value })
    });
    const today = computed(() => constructorToday(props.value.timezone, new Date()));
    const timezone = computed({
      get: () => props.value.timezone,
      set: (value: string) => emit('input', { ...props.value, timezone: value })
    });
    return { delivery, deliveryDate, today, timezone, isMobile, revealOpenSelectList };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$radio-size: 1.5rem;
$detail-indent: 2.125rem;

.constructor-delivery {
  @include constructor-form;

  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  ._options {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  ._option {
    --radio-container-padding: 0;
    --radio-container-align-items: center;
    --radio-content-margin: 0 0 0 0.625rem;
    --radio-checkmark-size: #{$radio-size};
    --radio-background: transparent;

    ::v-deep .sf-radio__checkmark {
      --radio-checkmark-border-color: #{$constructor-control-border};
      --radio-checkmark-border-width: 1px;

      background: var(--c-white);
    }

    &.sf-radio--is-active ::v-deep .sf-radio__checkmark {
      --radio-checkmark-border-color: var(--gift-card-accent);
      --radio-checkmark-border-width: 7px;
    }
  }

  ._name {
    color: $constructor-text;
    font-size: 1rem;
    font-weight: var(--font-light);
    line-height: 1.35;
  }

  ._detail {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding-left: $detail-indent;
  }

  ._timezone {
    @include constructor-underline;

    --select-width: 100%;

    ::v-deep .sf-select__selected {
      display: block;
      padding-right: 1.75rem;
    }
  }

  ._help {
    margin: 0;
    font-weight: var(--font-light);
  }

  ._alert {
    margin: 0;
    color: var(--widget-error-message-color, var(--c-danger-variant));
    font-size: 0.875rem;
  }

  ._detail .sf-input {
    @include constructor-input;
  }

  @include for-mobile {
    gap: 0.625rem;

    ._options {
      gap: 0.625rem;
    }
  }
}
</style>
