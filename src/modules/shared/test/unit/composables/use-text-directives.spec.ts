import { useTextDirectives } from '../../../composables/use-text-directives';

let mockStore: { getters: Record<string, any>, dispatch: jest.Mock };

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => mockStore
}));

function deferred () {
  let resolveLater: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => { resolveLater = resolve; });
  return { promise, resolve: () => resolveLater() };
}

describe('useTextDirectives', () => {
  let pendingCounts: ReturnType<typeof deferred>[];
  let processTextParts: jest.Mock;

  beforeEach(() => {
    pendingCounts = [];
    processTextParts = jest.fn();
    mockStore = {
      getters: { 'product/getProductBySkuDictionary': {} },
      dispatch: jest.fn(() => {
        const pending = deferred();
        pendingCounts.push(pending);
        return pending.promise;
      })
    };
  });

  it('discards a slower earlier run and keeps the latest result', async () => {
    const { processDirectivesInText, isDirectivesProcessing } = useTextDirectives(processTextParts);

    const earlier = processDirectivesInText('Server {{ orderedPlushiesCount() }}');
    await processDirectivesInText('New description');

    expect(processTextParts).toHaveBeenCalledTimes(1);
    expect(processTextParts).toHaveBeenLastCalledWith(['New description']);
    expect(isDirectivesProcessing.value).toBe(false);

    pendingCounts[0].resolve();
    await earlier;

    expect(processTextParts).toHaveBeenCalledTimes(1);
    expect(isDirectivesProcessing.value).toBe(false);
  });

  it('stays processing until the latest run finishes when an earlier run finishes first', async () => {
    const { processDirectivesInText, isDirectivesProcessing } = useTextDirectives(processTextParts);

    const earlier = processDirectivesInText('Server {{ orderedPlushiesCount() }}');
    const latest = processDirectivesInText('New {{ orderedPlushiesCount() }}');

    pendingCounts[0].resolve();
    await earlier;

    expect(processTextParts).not.toHaveBeenCalled();
    expect(isDirectivesProcessing.value).toBe(true);

    pendingCounts[1].resolve();
    await latest;

    expect(processTextParts).toHaveBeenCalledTimes(1);
    expect(processTextParts.mock.calls[0][0][0]).toBe('New ');
    expect(isDirectivesProcessing.value).toBe(false);
  });
});
