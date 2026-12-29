import { readCustomizationRouteQuery } from '../../../helpers/customization-query';

describe('customization query', () => {
  it('reads all six legacy names and lets a new pair win for its option', () => {
    expect(readCustomizationRouteQuery({
      customization: 'front_design.paw',
      product_design: 'a',
      background_design: 'b',
      background_style: 'c',
      back_design: ['one', 'two'],
      front_design: 'star',
      keychain_style: 'd',
      utm_source: 'test'
    })).toEqual([
      ['front_design', 'paw'],
      ['product_design', 'a'],
      ['background_design', 'b'],
      ['background_style', 'c'],
      ['back_design', 'one'],
      ['back_design', 'two'],
      ['keychain_style', 'd']
    ]);
  });
});
