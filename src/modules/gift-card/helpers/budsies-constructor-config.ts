import { ConstructorConfig, ConstructorProductDefinition, ConstructorUpgradeCopy } from './constructor-config';
import { constructorBundleSkus, constructorUpgradeNames } from './constructor-labels';
import { constructorUpgradeSkus } from './constructor-catalog';

const upgradeDescriptions: Record<string, Record<string, string>> = {
  budsie: {
    faux_furs: 'Specialty faux fur, matched as closely as possible to the drawing.',
    sneak_peek: 'A preview photo before it’s finished, plus a few rounds of changes.'
  },
  selfie: {
    sneak_peek: "A preview photo before it's finished.",
    recordable_voice: 'A recorded message they can play from a pouch inside their Selfie.'
  }
};

export const budsiesConstructorProducts: readonly ConstructorProductDefinition[] = [
  {
    id: 'budsie',
    name: 'Budsie',
    caption: 'A custom plushie from a drawing',
    bundleSku: constructorBundleSkus.budsie,
    variantSku: constructorBundleSkus.budsie,
    shippingSku: 'simpleBudsie',
    upgradeSkus: constructorUpgradeSkus.budsie
  },
  {
    id: 'selfie',
    name: 'Selfie',
    caption: 'A custom plushie from a photo',
    bundleSku: constructorBundleSkus.selfie,
    variantSku: constructorBundleSkus.selfie,
    shippingSku: 'simpleSelfie',
    upgradeSkus: constructorUpgradeSkus.selfie
  },
  {
    id: 'commission',
    name: 'Specialty Commission',
    caption: 'For original characters, detailed illustrations, and complex designs.',
    summaryDetail: 'Our most detailed plushie — custom pattern, specialty furs, progress photos and two rounds of changes included.',
    bundleSku: constructorBundleSkus.commission,
    variantSku: constructorBundleSkus.commission,
    shippingSku: 'specialtyCommission',
    upgradeSkus: constructorUpgradeSkus.commission
  }
];

const popularUpgrades = 'popular';

export const budsiesConstructorConfig: ConstructorConfig = {
  id: 'budsies',
  memorialEnabled: false,
  products: budsiesConstructorProducts,
  primaryProductCount: 2,
  upgradeMode: 'group',
  preferenceFor: () => popularUpgrades,
  shippingDisplay: 'combined',
  recipientCalendarCheck: false,
  nativeNumberAmount: true,
  thumbnailHeight: 171,
  kitSku: 'CreativityKit_bundle',
  copy: {
    stepOneTitle: 'Build your gift',
    productsHelp: 'Your gift card can be used toward anything at budsies.com.',
    otherProductsTitle: 'Looking for something more detailed?',
    quantityTitle: 'How many plushies?',
    quantityHelp: 'All plushies go on one gift card. Gifting kids separately? Add a new gift card for each.',
    summaryTitle: 'Your gift',
    summaryCardTitle: 'What your gift covers',
    summaryUpgradesLabel: 'Popular upgrades',
    shippingLabel: 'Shipping & taxes to {country}',
    balance: {
      anonymous: 'They get the full balance — any leftover can be spent on anything at budsies.com.',
      named: '{name} gets the full balance — any leftover can be spent on anything at budsies.com.'
    },
    upgradeCopy: (productId, sku): ConstructorUpgradeCopy => ({
      name: constructorUpgradeNames[productId][sku],
      description: upgradeDescriptions[productId][sku]
    }),
    recapLabel: () => 'Your gift:',
    upgradeRecap: (translate, phrase, enabled) =>
      translate(enabled ? '{quantity} {plush} · popular upgrades' : '{quantity} {plush} · no upgrades', phrase.values),
    valueExplanation: productChosen => productChosen
      ? 'Covers the plushie, shipping & tax, rounded up to the nearest $5. Every dollar stays part of the gift — any leftover can be spent at budsies.com.'
      : 'Good for anything they dream up at budsies.com: Budsies, Selfies, puppets, pillows and more.',
    messagePlaceholder: (amountChosen, productId) => {
      if (amountChosen) return 'Merry Christmas, sweetie! Can\'t wait to see what you create. Love you!';
      return productId === 'selfie'
        ? 'Merry Christmas, sweetie! Can\'t wait to see which photo you pick. Love you!'
        : 'Merry Christmas, sweetie! Can\'t wait to see what you draw. Love you!';
    },
    arrivalNote: () => 'Arrives by email in minutes — or on the date you choose.'
  }
};
