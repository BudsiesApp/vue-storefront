<template>
  <div class="constructor-selection">
    <section class="_block _amount">
      <div class="_amounts" role="group" :aria-label="$t('Gift card amount').toString()">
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
        <label v-if="amountChoice === 'other'" class="_custom-amount">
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

    <section class="_block _products-section">
      <SfHeading
        id="constructor-product-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Pick a product to estimate the total.')"
      />

      <p class="_help">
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
      <SfHeading
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Shipping & tax')"
      />

      <p class="_help">
        {{ shippingHelp }}
      </p>

      <div class="_box _widget">
        <label class="_switch-row">
          <strong id="constructor-charges-title" class="_switch-title">{{ $t('Include estimated shipping & tax') }}</strong>
          <input
            v-model="includeCharges"
            type="checkbox"
            role="switch"
            name="constructor-charges"
            aria-labelledby="constructor-charges-title"
            class="_switch-input"
          >
          <span class="_switch" aria-hidden="true" />
        </label>

        <div v-if="includeCharges" class="_destination-fields">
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

            <div class="_shipping-row">
              <span class="_shipping-label">
                {{ taxesLabel }}<span class="mobile-only">: {{ taxesAmount || '—' }}</span>
              </span>

              <span class="_shipping-price desktop-only">
                {{ taxesAmount || '—' }}
              </span>
            </div>
          </div>
        </div>

        <p v-else class="_off-note">
          {{ chargesOffNote }}
        </p>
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
      :help="upgradesHelp"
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
import MMultiselect from 'theme/components/molecules/m-multiselect.vue';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';

export interface GiftSelection {
  product: string;
  quantity: number;
  country: string;
  usState: string;
  preferences: string[];
  includeCharges: boolean;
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
    shippingHelp: { type: String, required: true },
    chargesOffNote: { type: String, required: true },
    upgradesHelp: { type: String, required: true },
    presets: { type: Array as PropType<number[]>, required: true },
    minimum: { type: Number, default: 0 },
    maximum: { type: Number, default: 0 },
    amountError: { type: String, default: '' }
  },
  setup (props, { emit }) {
    const amountTouched = ref(false);
    watch(() => props.value.amountChoice, () => { amountTouched.value = false; });
    function field<K extends keyof GiftSelection> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: GiftSelection[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    return {
      amountTouched,
      shownAmountError: computed(() => amountTouched.value ? props.amountError : ''),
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
      includeCharges: field('includeCharges')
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

  ._amount ._amounts {
    margin-top: 0;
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

  ._products-section {
    padding-top: 2.25rem;
    border-top: $constructor-border-width solid $constructor-divider-light;

    @include for-mobile {
      padding-top: var(--spacer-lg);
    }
  }

  ._box {
    @include constructor-card;

    overflow: hidden;
  }

  ._switch-row {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 1rem;
    cursor: pointer;
  }

  ._switch-title {
    font-weight: var(--font-bold);
  }

  ._switch-input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }

  ._switch {
    position: relative;
    flex: none;
    width: 3.25rem;
    height: 1.75rem;
    border-radius: 1.75rem;
    background: $constructor-border;
    transition: background-color 0.2s;

    &::after {
      position: absolute;
      top: 0.1875rem;
      left: 0.1875rem;
      width: 1.375rem;
      height: 1.375rem;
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
      transform: translateX(1.5rem);
    }
  }

  ._switch-input:focus-visible + ._switch {
    outline: 2px solid var(--gift-card-accent);
    outline-offset: 2px;
  }

  ._destination-fields,
  ._off-note {
    padding: 1rem;
    border-top: 1px solid $constructor-divider-light;
  }

  ._destination-fields {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  ._off-note {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.875rem;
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

    ._amounts button {
      padding: 0.5rem 0.75rem;
      font-size: 0.8125rem;
    }

    ._shipping {
      font-size: 0.8125rem;
    }
  }
}
</style>
