import { Logger } from '@vue-storefront/core/lib/logger';
import { TextPart, useTextDirectives } from '../../../composables/use-text-directives';

let mockIsServer = false;
const mockStore: { dispatch: jest.Mock, getters: Record<string, any> } = { dispatch: jest.fn(), getters: {} };

jest.mock('@vue-storefront/core/application-services', () => ({ useStore: () => mockStore }));
jest.mock('@vue-storefront/core/helpers', () => ({ get isServer () { return mockIsServer; } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: jest.fn(() => jest.fn()) } }));
jest.mock('src/modules/budsies/types/statistic-metric', () => ({ StatisticMetric: { ORDERED_PLUSHIES_COUNT: 'orderedPlushiesCount' } }));

const pricedCampaign = 'Was {{productSpecificPrice(unknown, regular)}}, now {{productPrice(unknown)}} or {{productPrice(known)}}, ' +
  'save {{priceValue(10)}} with {{couponCode(NEW10)}}';

describe('useTextDirectives', () => {
  let rendered: TextPart[];
  let processing: ReturnType<typeof useTextDirectives>;

  const renderedText = () => rendered
    .map(part => typeof part === 'string' ? part : `[${Object.values(part).slice(1).join(' ')}]`)
    .join('');

  beforeEach(() => {
    mockIsServer = false;
    mockStore.getters = { 'product/getProductBySkuDictionary': { known: { sku: 'known' } } };
    mockStore.dispatch.mockReset();
    jest.mocked(Logger.error).mockClear();
    rendered = [];
    processing = useTextDirectives(parts => { rendered = parts; });
  });

  it('renders a campaign without the prices that could not be loaded', async () => {
    mockStore.dispatch.mockRejectedValue(new Error('search failed'));

    await processing.processDirectivesInText(pricedCampaign);

    expect(rendered.filter(part => typeof part !== 'string')).toEqual([
      expect.objectContaining({ productSku: 'known' }),
      expect.objectContaining({ amount: 10 }),
      expect.objectContaining({ couponCode: 'NEW10' })
    ]);
    expect(rendered.filter(part => typeof part === 'string').join('')).toBe('Was , now  or , save  with ');
    expect(processing.isDirectivesProcessing.value).toBe(false);
  });

  it.each(['resolve', 'reject'])('keeps the newer campaign when an earlier lookup settles late with %s', async outcome => {
    let settle!: () => void;
    mockStore.dispatch.mockReturnValueOnce(new Promise<void>((resolve, reject) => {
      settle = outcome === 'resolve' ? resolve : () => reject(new Error('search failed'));
    }));
    const previous = processing.processDirectivesInText('Old {{productPrice(unknown)}} {{couponCode(OLD)}}');
    expect(processing.isDirectivesProcessing.value).toBe(true);

    await processing.processDirectivesInText('New {{couponCode(NEW10)}}');
    const latest = renderedText();
    expect(latest).toContain('NEW10');
    expect(processing.isDirectivesProcessing.value).toBe(false);

    settle();
    await previous;
    expect(renderedText()).toBe(latest);
    expect(processing.isDirectivesProcessing.value).toBe(false);
  });

  it('stays in the loading state until the latest text is ready', async () => {
    let finishLatest!: () => void;
    mockStore.dispatch
      .mockRejectedValueOnce(new Error('search failed'))
      .mockReturnValueOnce(new Promise<void>(resolve => { finishLatest = resolve; }));
    const previous = processing.processDirectivesInText('Old {{productPrice(unknown)}}');
    const latest = processing.processDirectivesInText('New {{productPrice(unknown)}}');

    await previous;
    expect(rendered).toEqual([]);
    expect(processing.isDirectivesProcessing.value).toBe(true);

    finishLatest();
    await latest;
    expect(renderedText()).toBe('New ');
    expect(processing.isDirectivesProcessing.value).toBe(false);
  });

  it('rejects on the server when a price lookup fails', async () => {
    mockIsServer = true;
    mockStore.dispatch.mockRejectedValue(new Error('search failed'));

    await expect(processing.processDirectivesInText(pricedCampaign)).rejects.toThrow('search failed');
    expect(rendered).toEqual([]);
  });
});
