import { ConstructorConfig } from './constructor-config';
import {
  petsiesConstructorProducts,
  petsiesUpgradeNames,
  petsiesUpgradePreferences
} from './petsies-constructor-products';

const upgradeDescriptions: Record<string, string> = {
  toe_beans: 'Soft silicone paw pads for their plush. They’ll choose the color when they order.',
  weighted_plushies: 'A sewn-in weighted insert gives their plush a heavier feel when they hug it.',
  memory_pocket: 'A small pocket sewn into their plush to hold a keepsake.',
  heartbeat_insert: 'A sound insert that gives their plush a gentle heartbeat.',
  sneak_peek: 'A preview photo before it’s finished, plus a few rounds of changes.',
  golf_cover_sneak_peek: 'Review the finished cover and request a few rounds of changes.',
  sneak_peek_huggables: 'A preview photo of the finished plush, plus a few rounds of changes. Every Huggable already includes an artwork preview.'
};

export const petsiesConstructorConfig: ConstructorConfig = {
  id: 'petsies',
  memorialEnabled: true,
  products: petsiesConstructorProducts,
  primaryProductCount: 4,
  upgradeMode: 'individual',
  preferenceFor: sku => petsiesUpgradePreferences[sku as keyof typeof petsiesUpgradePreferences],
  ratesUpgradeSku: 'weighted_plushies',
  shippingDisplay: 'separate',
  recipientCalendarCheck: true,
  copy: {
    stepOneTitle: 'Build your gift card',
    productsHelp: 'Your friend can still choose anything they love at mypetsies.com.',
    otherProductsTitle: 'Looking for something different?',
    quantityTitle: 'How many?',
    quantityHelp: 'All items go on one gift card. Sending gifts to a few people? Add a card for each person.',
    summaryTitle: 'Your gift card',
    summaryCardTitle: 'How we calculated your gift card',
    shippingLabel: 'Shipping to {country}',
    taxesLabel: 'Estimated taxes to {country}',
    balance: {
      anonymous: 'They can spend the full amount on anything at mypetsies.com.',
      named: '{name} can spend the full amount on anything at mypetsies.com.'
    },
    upgradeCopy: (_productId, sku) => ({ name: petsiesUpgradeNames[sku], description: upgradeDescriptions[sku] }),
    recapLabel: amountChosen => amountChosen ? 'Your gift:' : 'Calculated for:',
    upgradeRecap: (translate, phrase, enabled, upgradeName) => {
      const product = translate(phrase.key, phrase.values);
      return translate(enabled ? '{product} · {upgrade}' : '{product} · no upgrades', { product, upgrade: upgradeName });
    },
    valueExplanation: productChosen => productChosen
      ? 'We add up the product cost, selected upgrades, shipping & tax, then round up to the nearest $5. Your friend can spend the full amount on anything at mypetsies.com.'
      : 'Good for anything at mypetsies.com: custom plush, pillows, blankets and more.',
    messagePlaceholder: amountChosen => amountChosen
      ? 'Merry Christmas, sweetie! Can\'t wait to see what you choose. Love you!'
      : 'Merry Christmas, sweetie! Can\'t wait to see which photo you pick. Love you!',
    arrivalNote: scheduling => scheduling
      ? 'Arrives by email in minutes — or on the date you choose.'
      : 'Arrives by email in minutes.'
  }
};
