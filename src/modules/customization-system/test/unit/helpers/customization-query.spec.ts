import { convertLegacyCustomizationQuery, readCustomizationQuery, readCustomizationRouteQuery } from '../../../helpers/customization-query';

describe('customization query', () => {
  it('reads repeated pairs, splits on the first dot and ignores malformed pairs', () => {
    const query = new URLSearchParams('customization=style.first&customization=style.second.part&customization=bad&customization=.bad&customization=bad.');
    expect(readCustomizationQuery(query)).toEqual([['style', 'first'], ['style', 'second.part']]);
  });

  it('gives valid new pairs precedence over legacy values and keeps unrelated entries', () => {
    const query = new URLSearchParams('customization=front_design.paw&front_design=star&back_design=one&back_design=two&utm_source=test');
    expect(readCustomizationQuery(query)).toEqual([['front_design', 'paw'], ['back_design', 'one'], ['back_design', 'two']]);
    const converted = convertLegacyCustomizationQuery(query);
    expect(converted.getAll('customization')).toEqual(['front_design.paw', 'back_design.one', 'back_design.two']);
    expect(converted.get('utm_source')).toBe('test');
    expect(converted.has('front_design')).toBe(false);
  });

  it('uses legacy values when a new pair for the option is malformed', () => {
    expect(readCustomizationQuery(new URLSearchParams('customization=front_design.&front_design=paw')))
      .toEqual([['front_design', 'paw']]);
  });

  it('reads route selections without URLSearchParams in the SSR sandbox', () => {
    const original = global.URLSearchParams;
    try {
      (global as any).URLSearchParams = undefined;
      expect(readCustomizationRouteQuery({ customization: ['front_design.paw', 'back_design.heart'] }))
        .toEqual([['front_design', 'paw'], ['back_design', 'heart']]);
    } finally {
      global.URLSearchParams = original;
    }
  });
});
