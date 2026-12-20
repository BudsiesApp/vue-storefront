import { designThumbnail, designThumbnailAspectRatio, designThumbnailHeight } from '../../helpers/design-images';

jest.mock('@vue-storefront/core/helpers', () => ({
  getThumbnailPath: (image: string, width: number, height: number, type: string) => `/img/${width}/${height}/${type}/${image}`
}));

const wideDesign = { image: 'wide.png', width: 900, height: 400 } as any;

describe('Gift card design thumbnails', () => {
  it('keeps the proportions of a wide design, 256 × 114 for a 900 × 400 card', () => {
    expect(designThumbnailHeight(wideDesign)).toBe(114);
    expect(designThumbnail(wideDesign)).toBe('/img/256/114/am_gift_card/wide.png');
    expect(designThumbnailAspectRatio(wideDesign)).toBeCloseTo(2.25);
  });

  it('uses the storefront height when one is fixed, 256 × 171 for Budsies', () => {
    expect(designThumbnailHeight(wideDesign, 171)).toBe(171);
    expect(designThumbnail(wideDesign, 171)).toBe('/img/256/171/am_gift_card/wide.png');
    expect(designThumbnailAspectRatio(wideDesign, 171)).toBeCloseTo(256 / 171);
  });
});
