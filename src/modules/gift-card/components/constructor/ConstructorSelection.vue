<template>
  <div class="constructor-selection">
    <section v-if="config.memorialEnabled" class="_block _memorial">
      <SfHeading
        id="constructor-memorial-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Is this gift for someone who has lost a pet?')"
      />

      <div class="_answers" role="radiogroup" aria-labelledby="constructor-memorial-label">
        <label class="_answer">
          <input v-model="memorialAnswer" type="radio" name="constructor-memorial" value="yes" class="_answer-input">
          {{ $t('Yes') }}
        </label>
        <label class="_answer">
          <input v-model="memorialAnswer" type="radio" name="constructor-memorial" value="no" class="_answer-input">
          {{ $t('No') }}
        </label>
      </div>
    </section>

    <section class="_block _amount">
      <SfHeading
        id="constructor-amount-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Already have a budget in mind?')"
      />

      <p class="_help">
        {{ $t('Choose your own gift card amount.') }}
      </p>

      <div ref="amountSelector" class="_amounts" role="group" aria-labelledby="constructor-amount-label">
        <SfButton
          v-for="preset in presets"
          :key="preset"
          class="sf-button--pure"
          type="button"
          :aria-pressed="amountChoice === String(preset) ? 'true' : 'false'"
          @click="amountChoice = String(preset)"
        >
          {{ '$' + preset }}
        </SfButton>
        <SfButton
          class="sf-button--pure"
          type="button"
          :aria-pressed="amountChoice === 'other' ? 'true' : 'false'"
          @click="amountChoice = 'other'"
        >
          {{ $t('Other amount') }}
        </SfButton>
        <label v-if="amountChoice === 'other'" ref="amountAnchor" class="_custom-amount">
          <span class="_custom-amount-label">{{ $t('Amount in USD') }}</span>
          <span class="_custom-amount-input">
            <span class="_dollar" aria-hidden="true">$</span>
            <SfInput
              id="constructor-custom-amount"
              :value="customAmount"
              type="number"
              inputmode="numeric"
              step="1"
              :min="minimum"
              :max="maximum"
              :aria-label="$t('Amount in USD').toString()"
              :valid="!shownAmountError"
              :error-message="shownAmountError"
              @input="customAmount = $event || ''"
              @blur="amountTouched = true"
            />
          </span>
        </label>
      </div>
    </section>

    <section class="_block">
      <SfHeading
        id="constructor-product-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Not sure how much to give?')"
      />

      <p class="_help">
        {{ $t('Use our calculator to find out.') }}
        {{ $t(config.copy.productsHelp) }}
      </p>

      <div
        v-for="(group, groupIndex) in productGroups"
        :key="groupIndex"
        class="_products-group"
      >
        <strong v-if="groupIndex > 0" class="_other-title">
          {{ $t(config.copy.otherProductsTitle) }}
        </strong>

        <div
          class="_products _widget"
          :class="{ '-amount-selected': amountChoice }"
          role="group"
          :aria-labelledby="groupIndex > 0 ? undefined : 'constructor-product-label'"
          :aria-label="groupIndex > 0 ? $t(config.copy.otherProductsTitle).toString() : undefined"
        >
          <SfRadio
            v-for="option in group"
            :key="option.id"
            :selected="amountChoice ? '' : product"
            :value="option.id"
            name="product"
            class="_product-option"
            @input="product = $event"
          >
            <template #label>
              <span v-if="option.badge" class="_product-badge">{{ option.badge }}</span>
              <div class="_product">
                <BaseImage
                  v-if="option.image"
                  class="_product-image"
                  :class="{ '-transparent': option.transparentImage }"
                  :src="option.image"
                  :alt="option.name"
                  :aspect-ratio="1"
                />

                <div class="_product-copy">
                  <strong class="_product-name">
                    {{ option.name }}
                  </strong>

                  <span v-if="option.variant" class="_product-variant">
                    {{ option.variant }}
                  </span>

                  <span class="_product-caption">
                    {{ option.caption }}
                  </span>

                  <span v-if="option.price" class="_product-price">
                    {{ option.price }}
                  </span>
                </div>
              </div>
            </template>
          </SfRadio>
        </div>
      </div>
    </section>

    <section v-if="product" class="_block _quantity">
      <div class="_quantity-copy">
        <SfHeading
          id="constructor-quantity-label"
          class="_question sf-heading--left sf-heading--no-underline"
          :level="3"
          :title="$t(config.copy.quantityTitle)"
        />

        <p class="_help desktop-only">
          {{ $t(config.copy.quantityHelp) }}
        </p>
      </div>

      <ACustomProductQuantity
        v-model="quantity"
        :max="5"
        aria-labelledby="constructor-quantity-label"
      />

      <p class="_help _quantity-help mobile-only">
        {{ $t(config.copy.quantityHelp) }}
      </p>
    </section>

    <section v-if="product" class="_block _ship">
      <label id="constructor-country-label" class="_field-label">
        {{ $t('Recipient’s shipping country') }} *
      </label>

      <MMultiselect
        v-model="country"
        class="_destination _country"
        name="constructor-country"
        id-field="code"
        label-field="name"
        labelled-by="constructor-country-label"
        autocomplete=""
        :options="countryOptions"
      />

      <template v-if="showState">
        <label id="constructor-state-label" class="_field-label _state-label">
          {{ $t('Recipient’s state (optional)') }}
        </label>

        <MMultiselect
          v-model="usState"
          class="_destination _state"
          name="constructor-state"
          id-field="value"
          label-field="name"
          labelled-by="constructor-state-label"
          autocomplete=""
          :options="stateOptions"
          :required="false"
          :prevent-deselect="true"
          :preserve-order="true"
          :search-fields="['name', 'code']"
        />
      </template>

      <div class="_shipping">
        <div class="_shipping-row">
          <span class="_shipping-label">
            {{ shippingLabel }}<span class="mobile-only">: {{ shippingAmount || '—' }}</span>
          </span>

          <span class="_shipping-price desktop-only">
            {{ shippingAmount || '—' }}
          </span>
        </div>

        <div v-if="config.shippingDisplay === 'separate'" class="_shipping-row">
          <span class="_shipping-label">
            {{ taxesLabel }}<span class="mobile-only">: {{ taxesAmount || '—' }}</span>
          </span>

          <span class="_shipping-price desktop-only">
            {{ taxesAmount || '—' }}
          </span>
        </div>
      </div>
    </section>

    <component
      :is="config.upgradeMode === 'group' ? 'constructor-upgrade-group' : 'constructor-upgrades'"
      v-if="upgrades.length"
      v-model="preferences"
      class="_block"
      :quantity="quantity"
      :upgrades="upgrades"
      :amount="upgradesAmount"
    />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { SfButton, SfHeading, SfInput, SfRadio } from '@storefront-ui/vue';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import ConstructorUpgrades from './ConstructorUpgrades.vue';
import ConstructorUpgradeGroup from './ConstructorUpgradeGroup.vue';
import type { ConstructorConfig } from '../../helpers/constructor-config';
import type { GiftCardMemorialAnswer } from '../../types/GiftCardMemorialAnswer';
import MMultiselect from 'theme/components/molecules/m-multiselect.vue';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';

export interface GiftSelection {
  product: string;
  quantity: number;
  country: string;
  usState: string;
  preferences: string[];
  memorialAnswer: GiftCardMemorialAnswer;
  amountChoice: string;
  customAmount: string;
}

export interface ProductOption {
  id: string;
  name: string;
  variant?: string;
  caption: string;
  badge?: string;
  image?: string;
  transparentImage?: boolean;
  price?: string;
}

export interface UpgradeOption {
  preference: string;
  sku: string;
  name: string;
  image?: string;
  description: string;
  price: string;
}

export default defineComponent({
  name: 'ConstructorSelection',
  components: {
    SfButton,
    SfHeading,
    SfInput,
    ConstructorUpgrades,
    ConstructorUpgradeGroup,
    SfRadio,
    BaseImage,
    MMultiselect,
    ACustomProductQuantity
  },
  props: {
    value: {
      type: Object as PropType<GiftSelection>,
      required: true
    },
    config: {
      type: Object as PropType<ConstructorConfig>,
      required: true
    },
    /** Preferences of the keepsakes the memorial answer offers. */
    memorialPreferences: {
      type: Array as PropType<string[]>,
      default: () => []
    },
    productOptions: {
      type: Array as PropType<ProductOption[]>,
      required: true
    },
    countryOptions: {
      type: Array as PropType<{ code: string; name: string }[]>,
      required: true
    },
    stateOptions: {
      type: Array as PropType<{ value: string; name: string; code?: string }[]>,
      required: true
    },
    showState: {
      type: Boolean,
      default: false
    },
    upgrades: {
      type: Array as PropType<UpgradeOption[]>,
      required: true
    },
    upgradesAmount: {
      type: String,
      required: true
    },
    shippingLabel: {
      type: String,
      required: true
    },
    shippingAmount: {
      type: String,
      required: true
    },
    taxesLabel: {
      type: String,
      required: true
    },
    taxesAmount: {
      type: String,
      required: true
    },
    presets: { type: Array as PropType<number[]>, required: true },
    minimum: { type: Number, default: 0 },
    maximum: { type: Number, default: 0 },
    amountError: { type: String, default: '' }
  },
  setup (props, { emit }) {
    const amountAnchor = ref<HTMLElement | null>(null);
    const amountSelector = ref<HTMLElement | null>(null);
    const amountTouched = ref(false);
    watch(() => props.value.amountChoice, () => { amountTouched.value = false; });
    function field<K extends keyof GiftSelection> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: GiftSelection[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    return {
      amountAnchor,
      amountSelector,
      amountTouched,
      shownAmountError: computed(() => amountTouched.value ? props.amountError : ''),
      scrollToAmount: () => {
        if (props.amountError) amountTouched.value = true;
        const target = props.amountError ? amountAnchor.value : amountSelector.value;
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
      // The first products are the main choices; the rest follow under their own heading.
      productGroups: computed(() => [
        props.productOptions.slice(0, props.config.primaryProductCount),
        props.productOptions.slice(props.config.primaryProductCount)
      ]),
      product: computed({
        get: () => props.value.product,
        set: (value: string) => emit('input', { ...props.value, product: value, amountChoice: '' })
      }),
      amountChoice: computed({
        get: () => props.value.amountChoice,
        set: (value: string) => emit('input', { ...props.value, amountChoice: value, product: '' })
      }),
      // Safari renders the number input as text, so the input may report no value for nonnumeric text.
      customAmount: field('customAmount'),
      quantity: field('quantity'),
      country: field('country'),
      usState: field('usState'),
      preferences: field('preferences'),
      // A No removes the suggested keepsakes, including ones hidden by the current product, in one update.
      memorialAnswer: computed({
        get: () => props.value.memorialAnswer,
        set: (answer: GiftCardMemorialAnswer) => emit('input', {
          ...props.value,
          memorialAnswer: answer,
          preferences: answer === 'no'
            ? props.value.preferences.filter(preference => !props.memorialPreferences.includes(preference))
            : props.value.preferences
        })
      })
    };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

$product-thumbnail-size: 6.25rem;
$product-thumbnail-mobile-size: 4.75rem;
$stepper-sign-size: 0.75rem;
$stepper-sign-weight: 2px;

.constructor-selection {
  @include constructor-form;

  ._products {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;

    &.-amount-selected ._product-option {
      --radio-checkmark-transition: none;
      transition: none;
    }

    // A lone last card, such as Specialty Commission, fills the row.
    ._product-option:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }

  ._products-group {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;

    + ._products-group {
      margin-top: 1.5rem;

      ._products {
        margin-top: 0;
      }
    }
  }

  ._product-option {
    @include constructor-option;

    --radio-container-padding: 0.875rem;
    --radio-content-margin: 0;
    --radio-background: #{$constructor-selected-background};
    --radio-container-align-items: flex-start;

    ::v-deep .sf-radio__checkmark {
      display: none;
    }

    // Cards in a row share their height, so prices can sit on the bottom edge.
    ::v-deep .sf-radio__container,
    ::v-deep .sf-radio__content {
      display: flex;
      flex: 1;
      min-width: 0;
    }

    ::v-deep .sf-radio__content {
      align-self: stretch;
    }
  }

  ._product {
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
    flex: 1;
    min-width: 0;
    text-align: left;
  }

  ._product-image {
    flex: none;
    width: $product-thumbnail-size;
    overflow: hidden;
    background: $constructor-image-background;
    border-radius: $constructor-image-radius;

    &.-transparent {
      background: none;
    }
  }

  ._product-option {
    position: relative;
  }

  ._product-badge {
    position: absolute;
    top: 0;
    right: 0.875rem;
    transform: translateY(-50%);
    padding: 0.125rem 0.625rem;
    border-radius: 999px;
    background: $constructor-star;
    color: var(--c-blue);
    font-size: 0.75rem;
    font-weight: var(--font-semibold, 600);
    line-height: 1.4;
    white-space: nowrap;
  }

  ._product-copy {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    align-self: stretch;
    flex: 1;
    min-width: 0;
    line-height: 1.35;
  }

  ._product-name {
    font-size: 1.1875rem;
    font-weight: var(--font-bold);
    color: $constructor-text;
  }

  ._product-variant {
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    color: $constructor-text;
  }

  ._product-caption {
    font-size: 0.875rem;
    font-weight: var(--font-light);
    color: $constructor-muted;
  }

  ._product-price {
    font-size: 0.9375rem;
    font-weight: var(--font-bold);
    color: var(--gift-card-accent);
    margin-top: auto;
    padding-top: 0.25rem;
  }

  ._amount ._amounts,
  ._memorial ._answers {
    margin-top: var(--spacer-sm);
  }

  ._answers {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  ._answer {
    position: relative;
    display: inline-flex;
    justify-content: center;
    min-width: 4.5rem;
    padding: 0.5rem 1rem;
    border: 1px solid $constructor-border;
    border-radius: $constructor-image-radius;
    background: var(--c-white);
    color: $constructor-text;
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    line-height: 1.35;
    cursor: pointer;

    &:has(input:checked) {
      border-color: var(--gift-card-accent);
      box-shadow: inset 0 0 0 2px var(--gift-card-accent);
      background: $constructor-selected-background;
    }

    &:has(input:focus-visible) {
      outline: 2px solid var(--gift-card-accent);
      outline-offset: 2px;
    }
  }

  ._answer-input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  ._other-title {
    grid-column: 1 / -1;
    font-size: 1rem;
    font-weight: var(--font-bold);
    color: $constructor-text;
  }

  ._amounts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;

    button {
      padding: 0.5rem 1rem;
      border: 1px solid $constructor-border;
      border-radius: $constructor-image-radius;
      background: var(--c-white);
      color: $constructor-text;
      font-family: inherit;
      font-size: 0.875rem;
      font-weight: var(--font-bold);
      line-height: 1.35;
      cursor: pointer;
      display: inline-flex;
      text-transform: none;
    }

    button[aria-pressed='true'] {
      border-color: var(--gift-card-accent);
      box-shadow: inset 0 0 0 2px var(--gift-card-accent);
      background: $constructor-selected-background;
    }
  }

  // Its own row under the chips, so its label and underline don't sit out of line beside them.
  ._custom-amount {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    flex-basis: 100%;
    margin-top: 0.25rem;
  }

  ._custom-amount-label {
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    color: $constructor-text;
  }

  ._custom-amount-input {
    position: relative;
    align-self: stretch;
    font-size: 1rem;

    .sf-input {
      @include constructor-input;

      --input-padding: 0.375rem 0 0.375rem 0.875rem;
    }

    // Only the input is 12 rem wide; the error line may use the section's width.
    ::v-deep .sf-input__wrapper {
      width: 12rem;
      max-width: 100%;
    }
  }

  ._dollar {
    position: absolute;
    top: 0.375rem;
    left: 0;
    font-weight: var(--font-light);
    line-height: 1.5;
  }

  ._quantity {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--spacer-sm) var(--spacer-base);
  }

  // The copy takes the row's remaining width, so the stepper stays beside the heading.
  ._quantity-copy {
    flex: 1 1 0;
    min-width: 0;
  }

  ._quantity-help {
    flex-basis: 100%;
    margin: 0;
  }

  ._quantity ::v-deep .a-custom-product-quantity {
    gap: 0.875rem;

    // The font's "-" and "+" sit above the middle of the square, so the signs are drawn as bars
    // centred in it, with borders so they keep the text colour in forced-colors mode. The buttons'
    // accessible names are their aria-labels.
    ._handle {
      position: relative;
      width: 2rem;
      height: 2rem;
      border: 1px solid $constructor-text;
      border-radius: 0;
      color: $constructor-text;
      font-size: 0;

      &:focus-visible {
        outline: 2px solid var(--gift-card-accent);
        outline-offset: 2px;
      }

      &::before,
      &::after {
        position: absolute;
        top: 50%;
        left: 50%;
        width: $stepper-sign-size;
        height: 0;
        border-top: $stepper-sign-weight solid currentColor;
        content: '';
        transform: translate(-50%, -50%);
      }

      &::after {
        width: 0;
        height: $stepper-sign-size;
        border-top: 0;
        border-left: $stepper-sign-weight solid currentColor;
      }

      &.-down::after {
        content: none;
      }
    }

    ._value {
      min-width: 0.75rem;
      border: 0;
      font-size: 1.125rem;
      font-weight: var(--font-bold);
    }
  }

  ._ship {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  ._destination {
    --multiselect-margin: 0;
    --multiselect-tags-min-height: 0;
    --multiselect-tags-padding-top: 0;
    --input-margin: 0;
    --input-border-color: var(--gift-card-underline);

    align-self: stretch;

    ::v-deep .multiselect__tags {
      padding: 0.375rem 2rem 0.375rem 0;
      border-bottom-color: var(--gift-card-underline);
    }

    ::v-deep .multiselect__input,
    ::v-deep .multiselect__single {
      min-height: 0;
      line-height: 1.5;
      font-weight: var(--font-light);
    }

    ::v-deep .multiselect__single {
      display: block;
    }

    ::v-deep .m-multiselect__error-message {
      display: none;
    }
  }

  ._state-label {
    margin-top: var(--spacer-sm);
  }

  ._shipping {
    display: flex;
    flex-direction: column;
    gap: var(--spacer-xs);
    margin-top: var(--spacer-xs);
    font-size: 0.875rem;
    color: $constructor-muted;
  }

  ._shipping-row {
    display: flex;
    justify-content: space-between;
    gap: var(--spacer-sm);
  }

  ._shipping-label {
    font-weight: var(--font-light);
  }

  ._shipping-price {
    color: var(--gift-card-accent);
    font-size: 0.9375rem;
    font-weight: var(--font-bold);
  }

  @include for-mobile {
    ._products {
      grid-template-columns: minmax(0, 1fr);
      gap: 1rem;
    }

    ._product-option {
      --radio-container-padding: 0.75rem;
    }

    ._quantity {
      row-gap: 0.75rem;
    }

    ._product {
      align-items: center;
      gap: 0.75rem;
    }

    ._product-image {
      width: $product-thumbnail-mobile-size;
    }

    ._product-name {
      font-size: 1.0625rem;
    }

    ._amounts button,
    ._answer {
      padding: 0.5rem 0.75rem;
      font-size: 0.8125rem;
    }

    ._shipping {
      font-size: 0.8125rem;
    }
  }
}
</style>
