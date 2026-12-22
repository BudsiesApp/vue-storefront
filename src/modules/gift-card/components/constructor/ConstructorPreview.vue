<template>
  <div class="constructor-preview">
    <div
      ref="viewport"
      class="_viewport"
      :style="{ aspectRatio: `${width} / ${height}` }"
    >
      <BaseImage
        class="_fluid-background"
        :src="background"
        :fallback-srcset="backgroundSources"
        :aspect-ratio="width / height"
        :lazy="false"
        :alt="template.title"
      />
      <div
        class="_canvas"
        :style="canvasStyle"
      >
        <BaseImage
          class="_background"
          :src="background"
          :fallback-srcset="backgroundSources"
          :aspect-ratio="width / height"
          :lazy="false"
          alt=""
          aria-hidden="true"
        />
        <template v-if="profiled">
          <div
            v-for="(field, index) in fittedFields"
            :key="index"
            class="_field"
            :class="{ '-placeholder': field.placeholder, '-italic': field.italic }"
            :style="field.style"
          >
            <span
              v-for="(line, lineIndex) in field.lines"
              :key="lineIndex"
              class="_line"
            >
              <template v-for="(part, partIndex) in line">
                <span
                  v-if="part.kind === 'missing'"
                  :key="partIndex"
                  class="_missing"
                  :style="part.style"
                >
                  <i
                    v-for="box in part.boxes"
                    :key="box"
                    class="_box"
                    :style="{ left: `${(box - 1) * 0.5}em` }"
                  />
                </span>
                <span
                  v-else-if="part.kind === 'fallback'"
                  :key="partIndex"
                  class="_glyph"
                  style="width:0.5em"
                >
                  <svg
                    class="_outline"
                    viewBox="0 0 40 70"
                  >
                    <rect
                      x="2.5"
                      y="2.5"
                      width="35"
                      height="65"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="5"
                    />
                  </svg>
                </span>
                <span
                  v-else-if="part.kind === 'image'"
                  :key="partIndex"
                  class="_glyph"
                  :class="{ '-device': !cellStyle(part.text) }"
                  style="width:1.2em"
                >
                  <i
                    v-if="cellStyle(part.text)"
                    class="_art"
                    :style="cellStyle(part.text)"
                  />
                  <span
                    v-else
                    class="_device"
                  >{{ deviceEmoji(part.text) }}</span>
                </span>
                <span
                  v-else
                  :key="partIndex"
                >{{ part.text }}</span>
              </template>
            </span>
          </div>
        </template>
        <template v-else>
          <div
            v-for="(field, index) in template.fields"
            :key="index"
            class="_field"
            :style="fieldStyle(field)"
          >
            <div
              v-text="fieldText(field.name)"
            />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onBeforeUnmount, onMounted, PropType, ref, watch } from 'vue';
import { useI18n } from '@vue-storefront/core/application-services';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';
import { adaptGiftCardImage, PreviewField } from '../../helpers/amasty-contract';
import {
  cardFieldStyle,
  cardFieldText,
  fitCardText,
  isPetsiesCardFormat,
  usesCardFormat
} from '../../helpers/card-text-fit';
import { designBackground, designBackgroundSources } from '../../helpers/design-images';
import { EMOJI_SET, emojiSpelling, prepareCardValue } from '../../helpers/card-emoji';
import { useProvidedEmojiSheet } from '../../composables/use-emoji-sheet';
import { cardTextParts, loadCardFonts, measureCardGlyph } from '../../helpers/card-glyphs';

type PreviewTemplate = ReturnType<typeof adaptGiftCardImage>;

// Budsies-format text is rotated; the Petsies format is straight with visible overflow.
const rotatedFields = ['to', 'message', 'from'];

export default defineComponent({
  name: 'ConstructorPreview',
  components: { BaseImage },
  props: {
    template: {
      type: Object as PropType<PreviewTemplate>,
      required: true
    },
    recipient: {
      type: String,
      default: ''
    },
    sender: {
      type: String,
      default: ''
    },
    message: {
      type: String,
      default: ''
    },
    balance: {
      type: Number,
      default: undefined
    }
  },
  setup (props) {
    const i18n = useI18n();
    const emojiSheet = useProvidedEmojiSheet();
    const viewport = ref<HTMLElement | null>(null);
    const availableWidth = ref(0);
    let observer: ResizeObserver | undefined;
    const width = computed(() => props.template.width);
    const height = computed(() => props.template.height);
    const scale = computed(() => (availableWidth.value || width.value) / width.value);
    const canvasStyle = computed(() => ({
      width: width.value + 'px',
      height: height.value + 'px',
      transform: `scale(${scale.value})`,
      visibility: availableWidth.value > 0 ? 'visible' as const : 'hidden' as const
    }));
    const background = computed(() => designBackground(props.template));
    const backgroundSources = computed(() => designBackgroundSources(props.template));
    let frame: number | undefined;
    const measure = () => {
      availableWidth.value = viewport.value?.clientWidth || 0;
    };
    // Resizing the viewport inside the observer callback triggers "ResizeObserver loop" errors.
    const scheduleMeasure = () => {
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }

      frame = requestAnimationFrame(() => {
        frame = undefined;
        measure();
      });
    };
    const profiled = computed(() => usesCardFormat(props.template.cardFormat));
    const fontsReady = ref(false);
    // The preview stays mounted when the buyer switches designs, so a card-format design chosen later loads them too.
    const loadFonts = () => {
      if (profiled.value) loadCardFonts().then(() => { fontsReady.value = true; });
    };
    watch(profiled, loadFonts);
    onMounted(() => {
      loadFonts();
      measure();
      observer = new ResizeObserver(scheduleMeasure);
      if (viewport.value) {
        observer.observe(viewport.value);
      }
    });
    onBeforeUnmount(() => {
      observer?.disconnect();
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    });
    const fieldStyle = (field: PreviewField) =>
      `left:${field.x}px;top:${field.y}px;width:${field.width}px;height:${field.height}px;${field.css}`;
    const fieldValues = computed<Record<string, string>>(() => ({
      to: props.recipient || i18n.t('Recipient name').toString(),
      from: props.sender || i18n.t('Sender name').toString(),
      message: props.message || i18n.t('Your message').toString(),
      balance: props.balance === undefined ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(props.balance / 100),
      code: 'XXXX-XXXX-XXXX'
    }));
    const fieldText = (name: string) => fieldValues.value[name] || '';
    const cardContent = (field: PreviewField): { text: string, placeholder: boolean, value: string } | undefined => {
      const name = field.name;
      const personal: Record<string, [string, string]> = {
        to: [props.recipient, 'Their name,'],
        message: [props.message, 'Your message will appear here.'],
        from: [props.sender, '— Your name']
      };
      if (personal[name]) {
        const [entered, placeholder] = personal[name];
        if (!entered.trim()) return { text: placeholder, placeholder: true, value: '' };
        const value = prepareCardValue(name, entered, field.fontFamily);
        return { text: cardFieldText(name, value), placeholder: false, value };
      }
      if (name === 'balance' || name === 'code') return { text: fieldValues.value[name], placeholder: false, value: '' };
      return undefined;
    };
    // Text appears only once the shipped faces measure it, so it never shows a fallback-font fit.
    const fittedFields = computed(() => {
      if (!fontsReady.value) return [];
      const petsies = isPetsiesCardFormat(props.template.cardFormat);
      return props.template.fields.flatMap(field => {
        const content = cardContent(field);
        const style = cardFieldStyle(field, field.name === 'to' ? content?.value || '' : '', props.balance, props.template.cardFormat);
        const fit = content && style && fitCardText(content.text, style, field, measureCardGlyph);
        if (!fit) return [];
        return [{
          placeholder: content.placeholder,
          lines: fit.lines.map(line => cardTextParts(line || '\u00a0', fit.family).map(part => ({
            text: part.text,
            kind: part.kind,
            // Dompdf advances such a run by a space per character but spaces its boxes by its default 500 units.
            boxes: part.kind === 'missing' ? Array.from(part.text).length : 0,
            style: part.kind === 'missing' ? `width:${Array.from(part.text).length * measureCardGlyph(fit.family, ' ') / 1000}em` : ''
          }))),
          italic: fit.family === 'MontserratMediumItalic',
          // The format fixes padding and rotation; the saved CSS is not a style source for it.
          style: `left:${field.x}px;top:${field.y}px;width:${field.width}px;height:${field.height}px;padding:0;` +
            (petsies ? 'overflow:visible;' : '') +
            (!petsies && rotatedFields.includes(field.name) ? 'transform-origin:top left;transform:rotate(-1.1deg);' : '') +
            `color:${field.color};font-family:${fit.family};font-size:${fit.fontSize}px;line-height:${fit.lineHeight}px;` +
            'font-kerning:none;font-variant-ligatures:none;letter-spacing:0;word-spacing:0;white-space:normal;'
        }];
      });
    });
    // A sheet cell crops 64 px of the sheet into a 1.1 em square; an emoji without a cell or sheet is drawn by the device.
    const cellStyle = (marker: string) => {
      const cell = EMOJI_SET.cells[marker];
      if (!emojiSheet.value || !cell) return undefined;
      const { size, padding, columns, rows } = EMOJI_SET;
      const stride = size + 2 * padding;
      const unit = 1.1 / size;
      return `background-image:url(${emojiSheet.value});background-size:${columns * stride * unit}em ${rows * stride * unit}em;` +
        `background-position:${-(cell[0] * stride + padding) * unit}em ${-(cell[1] * stride + padding) * unit}em;`;
    };
    return { viewport, cellStyle, deviceEmoji: emojiSpelling, width, height, canvasStyle, background, backgroundSources, fieldStyle, fieldText, profiled, fittedFields };
  }
});
</script>

<style lang="scss" scoped>
.constructor-preview {
  ._viewport {
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: 2.67% / 4%;
  }

  ._canvas {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: top left;
  }

  ._fluid-background,
  ._background {
    display: block;
    width: 100%;
  }

  ._field {
    position: absolute;
    box-sizing: border-box;
    // Mirrors Amasty's ImageElementCssMerger in template pixels; card artwork, not storefront spacing.
    padding: 15px;
    overflow: hidden;
    text-align: left;
    color: var(--c-text);
    font-size: var(--font-sm);
    white-space: pre-wrap;
    overflow-wrap: anywhere;

    &.-placeholder {
      opacity: 0.5;
    }
  }

  // Block lines in a normal-white-space field: the markup's whitespace collapses instead of adding blank lines.
  ._line {
    display: block;
    white-space: pre;
  }

  // Dompdf draws characters the face lacks as the face's .notdef glyph (the preview draws Montserrat's box for every
  // face) but advances by a space per character, so boxes can overlap the next text. The box geometry is the glyph's,
  // in font units per 1000 em.
  ._missing {
    position: relative;
    display: inline-block;
    height: 0;
  }

  ._box {
    position: absolute;
    bottom: 0;

    &::before {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0.04em;
      box-sizing: border-box;
      width: 0.507em;
      height: 0.7em;
      border: solid currentColor;
      border-width: 0.07em 0.08em;
    }
  }

  // An image or generated box is a zero-height inline block on the baseline, so the line keeps its height.
  ._glyph {
    position: relative;
    display: inline-block;
    height: 0;
    white-space: nowrap;

    &.-device {
      line-height: 0;
      text-align: center;
    }
  }

  ._art {
    position: absolute;
    bottom: -0.13em;
    left: 0.05em;
    width: 1.1em;
    height: 1.1em;
    background-repeat: no-repeat;
  }

  ._device {
    font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif;
    font-size: 1.1em;
    font-style: normal;
    font-kerning: normal;
    font-variant-ligatures: normal;
  }

  // The stroke is drawn inside the 0.4 × 0.7 em view box, so it keeps its fractional width at small sizes.
  ._outline {
    position: absolute;
    bottom: 0;
    left: 0.05em;
    width: 0.4em;
    height: 0.7em;
    overflow: visible;
  }

  ._field.-italic ._box::before {
    left: -0.013em;
    transform: skewX(-11.31deg);
    transform-origin: bottom left;
  }

}
</style>
