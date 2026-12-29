import ImageHandlerService from 'src/modules/file-storage/image-handler.service';

import { getCustomizationSystemThumbnail } from '../../helpers/get-customization-system-thumbnail';
import { CustomizationStateItem } from '../../types/customization-state-item.interface';
import { Customization } from '../../types/customization.interface';
import { WidgetType } from '../../types/widget-type';

jest.mock('src/modules/file-storage', () => ({}));

const upload = (name: string) => ({ id: name, url: `artworks/${name}` });
const stateItem = (customization_id: string, value: CustomizationStateItem['value']) => ({ customization_id, value });

function getThumbnailPath (customizations: Customization[] | undefined, state: CustomizationStateItem[] | undefined) {
  const thumbnail = getCustomizationSystemThumbnail(customizations, state, new ImageHandlerService('https://images.test'));

  return thumbnail && new URL(thumbnail).pathname;
}

describe('getCustomizationSystemThumbnail', () => {
  it.each([
    ['a single photo', [stateItem('size', 'large'), stateItem('photo', upload('dog.jpg'))]],
    ['the first of several photos', [stateItem('colors', ['red']), stateItem('photo', [upload('dog.jpg'), upload('cat.jpg')])]],
    ['the first photo after a PDF', [stateItem('sketch', upload('sketch.PDF')), stateItem('photo', [upload('dog.jpg')])]]
  ])('uses %s without product details', (_, state) => {
    expect(getThumbnailPath(undefined, state)).toBe('/artworks/dog.jpg');
  });

  it.each([
    ['no choices', undefined],
    ['no upload', [stateItem('size', 'large'), stateItem('photo', [])]],
    ['an upload without a URL', [stateItem('photo', { id: 'dog', url: '' })]],
    ['only a PDF', [stateItem('photo', upload('sketch.pdf'))]]
  ])('returns nothing without product details for %s', (_, state) => {
    expect(getThumbnailPath(undefined, state)).toBeUndefined();
  });

  it('uses only the photo the product shows in the cart when its details are known', () => {
    const state = [stateItem('hidden', upload('cat.jpg')), stateItem('photo', upload('dog.jpg'))];
    const customization = (id: string, showInCart: boolean): any => (
      { id, showInCart, optionData: { displayWidget: WidgetType.IMAGE_UPLOAD } }
    );

    expect(getThumbnailPath([customization('hidden', false), customization('photo', true)], state)).toBe('/artworks/dog.jpg');
    expect(getThumbnailPath([customization('hidden', false)], state)).toBeUndefined();
    expect(getThumbnailPath([], state)).toBeUndefined();
  });
});
