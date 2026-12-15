import { actions } from '../../store/actions';
import { TaskQueue } from '@vue-storefront/core/lib/sync';

jest.mock('@vue-storefront/core/lib/sync', () => ({ TaskQueue: { execute: jest.fn() } }));
jest.mock('@vue-storefront/core/helpers', () => ({ processURLAddress: (url: string) => url }));

const execute = TaskQueue.execute as jest.Mock;

async function loadRewrite (targetPath: string) {
  execute.mockResolvedValue({
    code: 200,
    result: { target_path: targetPath, rewrite_options: 'RP' }
  });
  const state = { urlRewrite: {} };
  return actions.loadUrlRewrite({ state } as any, { requestPath: 'foo' });
}

it('ignores a rewrite to the same path with a trailing slash', async () => {
  expect(await loadRewrite('/foo/')).toBeNull();
});

it('preserves a trailing slash in the target query', async () => {
  expect(await loadRewrite('/create/?redirect=/example/')).toEqual({
    targetPath: 'create?redirect=/example/',
    redirectCode: 301
  });
});
