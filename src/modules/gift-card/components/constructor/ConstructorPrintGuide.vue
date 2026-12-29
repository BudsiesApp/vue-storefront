<template>
  <SfModal :visible="visible" class="constructor-print-guide" @close="$emit('close')">
    <!-- This element scrolls itself, so its touches must not reach the modal's iOS page-scroll lock. -->
    <div class="_guide" role="document" @touchmove.stop>
      <h2 class="_title">
        {{ $t('How to print your card') }}
      </h2>

      <p class="_muted">
        {{ $t('Choose') }} <b>{{ $t('“Email it to me”') }}</b> {{ $t('at delivery. After checkout, we’ll email you links to a personalized PDF and a high-resolution') }}
        <span class="_nb">{{ $t('4 × 6') }}</span> {{ $t('PNG to print at home or at a photo shop.') }}
      </p>

      <article class="_section">
        <h3>{{ $t('Print at home') }}</h3>
        {{ $t('Open the PDF from your email. Print on US Letter paper at') }} <b>{{ $t('Actual size (100%)') }}</b>{{ $t(', then cut along the trim marks. The gift code is already on the card.') }}
      </article>

      <article class="_section">
        <h3>{{ $t('Order a') }} <span class="_nb">{{ $t('4 × 6') }}</span> {{ $t('photo print') }}</h3>
        <ol>
          <li>
            {{ $t('Download the high-resolution') }} <span class="_nb">{{ $t('4 × 6') }}</span> {{ $t('PNG from your email. The code is left blank so the shop won’t see it.') }}
          </li>
          <li>
            {{ $t('Upload it to a photo shop’s website. Choose a') }} <b><span class="_nb">{{ $t('4 × 6') }}</span> {{ $t('print') }}</b> {{ $t('and check that the preview shows the whole card.') }}
          </li>
          <li>{{ $t('Choose a pickup location. Confirm the price and pickup time before you pay the shop. Printing costs extra.') }}</li>
          <li>
            {{ $t('After pickup,') }} <b>{{ $t('write the code from your email') }}</b> {{ $t('on the blank line before you give the card.') }}
          </li>
        </ol>

        <p class="_tip">
          {{ $t('A single') }} <span class="_nb">{{ $t('4 × 6') }}</span> {{ $t('print typically costs less than $1 in the US. Some shops offer same-day pickup. Prices, timing and artwork policies vary by location.') }}
        </p>

        <b>{{ $t('Find a photo shop near you on Google Maps') }}</b>
        <div class="_shops">
          <a v-for="shop in nearbyShops" :key="shop.label" target="_blank" rel="noopener noreferrer" :href="shop.href">{{ $t(shop.label) }} ↗</a>
        </div>
        <p class="_muted">
          {{ $t('Check with the store to confirm it offers photo printing and pickup.') }}
        </p>

        <b>{{ $t('Order a') }} <span class="_nb">{{ $t('4 × 6') }}</span> {{ $t('photo print online') }}</b>
        <div class="_shops">
          <a v-for="shop in onlineShops" :key="shop.label" target="_blank" rel="noopener noreferrer" :href="shop.href">{{ $t(shop.label) }} ↗</a>
        </div>
      </article>

      <SfButton type="button" class="_close sf-button--pure" @click="$emit('close')">
        {{ $t('Close') }} ✕
      </SfButton>
    </div>
  </SfModal>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfButton, SfModal } from '@storefront-ui/vue';

const nearbyShops = [
  { label: 'CVS Photo near me', href: 'https://www.google.com/maps/search/?api=1&query=CVS+Photo+near+me' },
  { label: 'Walgreens Photo near me', href: 'https://www.google.com/maps/search/?api=1&query=Walgreens+Photo+near+me' }
];
const onlineShops = [
  { label: 'CVS Photo', href: 'https://www.cvs.com/photo/photo-prints-prodid-7201007?skuId=455392' },
  { label: 'Walgreens Photo', href: 'https://photo.walgreens.com/store/prints-and-enlargements-details' }
];

export default defineComponent({
  name: 'ConstructorPrintGuide',
  components: { SfButton, SfModal },
  props: {
    visible: { type: Boolean, default: false }
  },
  setup () {
    return { nearbyShops, onlineShops };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

// Below 1024px the modal fills the screen; its content scrolls itself.
.constructor-print-guide {
  ._guide {
    width: 100%;
    color: $constructor-text;
    font-size: 0.875rem;
    line-height: 1.55;
    overflow-wrap: anywhere;
  }

  @include for-desktop {
    --modal-width: min(590px, 94vw);

    ._guide {
      max-height: 80vh;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
  }

  ._title {
    margin: 0 0 var(--spacer-xs);
    font-size: 1.125rem;
  }

  ._muted {
    margin: var(--spacer-2xs) 0 var(--spacer-sm);
    color: $constructor-muted;
  }

  ._section {
    padding: var(--spacer-sm) 0;
    border-top: 1px solid $constructor-divider-light;

    h3 {
      margin: 0 0 var(--spacer-2xs);
      color: var(--gift-card-accent);
      font-size: 1.0625rem;
    }

    ol {
      margin: var(--spacer-xs) 0;
      padding-left: var(--spacer-base);
    }

    li {
      padding: 0 0 var(--spacer-2xs) var(--spacer-2xs);
    }
  }

  ._tip {
    margin: var(--spacer-2xs) 0 var(--spacer-xs);
    padding: var(--spacer-xs) var(--spacer-sm);
    border-radius: 10px;
    background: $constructor-selected-background;
  }

  ._shops {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacer-xs) var(--spacer-sm);

    a {
      color: var(--gift-card-accent);
      font-weight: var(--font-bold);
      text-underline-offset: 3px;
    }
  }

  ._nb {
    white-space: nowrap;
  }

  ._close {
    display: inline-flex;
    margin-top: var(--spacer-xs);
    color: var(--gift-card-accent);
    font: inherit;
    font-weight: var(--font-bold);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}
</style>
