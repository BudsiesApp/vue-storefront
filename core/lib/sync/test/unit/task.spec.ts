import config from 'config';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import fetch from '@vue-storefront/core/lib/fetch';
import rootStore from '@vue-storefront/core/store';

import { execute } from '../../task';
import TaskResponseError from '../../types/TaskResponseError';

jest.mock('config', () => ({
  storeViews: { multistore: false },
  users: { tokenInHeader: false },
  queues: { maxNetworkTaskAttempts: 1 }
}));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (key: string) => key } }));
jest.mock('@vue-storefront/core/lib/fetch', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: { state: {}, dispatch: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ adjustMultistoreApiUrl: (url: string) => url, currentStoreView: () => ({}) }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {}, info: () => () => {}, debug: () => () => {}, log: () => () => {} } }));
jest.mock('@vue-storefront/core/lib/sync', () => ({ TaskQueue: { clearNotTransmited: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: {} }));
jest.mock('@vue-storefront/core/helpers', () => ({ processURLAddress: (url: string) => url, serial: jest.fn(), onlineHelper: {} }));
jest.mock('src/modules/shared', () => ({ BEFORE_STORE_BACKEND_API_REQUEST: 'before-request' }));

function createResponse (status: number, contentType: string, json: () => Promise<unknown>) {
  return { status, headers: { get: () => contentType }, json };
}

function createTask () {
  return { url: '/api/address/update?token={{token}}', payload: {}, silent: true } as any;
}

describe('TaskQueue response failures', () => {
  it.each([403, 503])('keeps HTTP %i when the response is not JSON', async (status) => {
    (fetch as jest.Mock).mockResolvedValue(createResponse(status, 'text/html', jest.fn()));

    const error = await execute(createTask()).catch((reason) => reason);

    expect(error).toBeInstanceOf(TaskResponseError);
    expect(error.status).toBe(status);
  });

  it('keeps the HTTP status when a JSON body cannot be parsed', async () => {
    (fetch as jest.Mock).mockResolvedValue(createResponse(502, 'application/json', () => Promise.reject(new SyntaxError('Unexpected token <'))));

    const error = await execute(createTask()).catch((reason) => reason);

    expect(error).toBeInstanceOf(TaskResponseError);
    expect(error.status).toBe(502);
  });

  it.each([403, 503])('keeps HTTP %i when a JSON body has no VSF API code', async (status) => {
    (fetch as jest.Mock).mockResolvedValue(createResponse(status, 'application/json', async () => ({ message: 'Forbidden' })));

    const error = await execute(createTask()).catch((reason) => reason);

    expect(error).toBeInstanceOf(TaskResponseError);
    expect(error.status).toBe(status);
  });

  it.each([
    ['text/html', async () => ({}), '/api/address/update?token={{token}}#fragment-secret', '/api/address/update'],
    ['application/json', async () => ({ message: 'Forbidden' }), 'https://user:password@example.com/api/address/update?token={{token}}#fragment-secret', 'https://example.com/api/address/update'],
    ['application/json', async () => ({}), 'http://[invalid?token={{token}}', '[invalid request URL]']
  ])('sanitizes the URL in %s response errors', async (contentType, json, url, expectedUrl) => {
    (fetch as jest.Mock).mockResolvedValue(createResponse(503, contentType, json));
    const task = { ...createTask(), url };

    const error = await execute(task, 'dummy-secret').catch((reason) => reason);

    expect(error).toBeInstanceOf(TaskResponseError);
    expect(error.status).toBe(503);
    expect(error.message).toContain(expectedUrl);
    expect(error.message).not.toMatch(/dummy-secret|password|fragment-secret/);
  });

  it.each([null, 'Forbidden'])('keeps the HTTP status when a JSON body is %p', async (body) => {
    (fetch as jest.Mock).mockResolvedValue(createResponse(503, 'application/json', async () => body));

    const error = await execute(createTask()).catch((reason) => reason);

    expect(error).toBeInstanceOf(TaskResponseError);
    expect(error.status).toBe(503);
  });

  it('keeps the original rejection for a network failure', async () => {
    const networkError = new TypeError('Failed to fetch');
    (fetch as jest.Mock).mockRejectedValue(networkError);

    await expect(execute(createTask())).rejects.toBe(networkError);
  });

  it('resolves a JSON error response with its result code', async () => {
    (fetch as jest.Mock).mockResolvedValue(createResponse(503, 'application/json', async () => ({ code: 503, result: { errorMessage: 'Down' } })));

    await expect(execute(createTask())).resolves.toMatchObject({ resultCode: 503 });
  });
});

describe('TaskQueue requests around a token refresh', () => {
  const state = rootStore.state as any;
  const users = config.users as any;
  const LOCK_POLL_INTERVAL = 1000;
  const unauthorized = { code: 401, result: 'Unauthorized' };

  /** Answers each request when the test says so */
  function holdResponses () {
    const respond: Record<string, (body: unknown) => void> = {};
    (fetch as jest.Mock).mockImplementation((url: string) => new Promise((resolve) => {
      respond[url] = (body) => resolve(createResponse(200, 'application/json', async () => body));
    }));
    return respond;
  }

  function holdRefresh () {
    let finish!: (token: string | null) => void;
    let fail!: (error: Error) => void;
    const refresh = new Promise((resolve, reject) => { finish = resolve; fail = reject; });
    (rootStore.dispatch as jest.Mock).mockImplementation((action) => action === 'user/refresh' ? refresh : Promise.resolve());
    return { finish, fail };
  }

  function send (name: string) {
    const settled = jest.fn();
    execute({ url: `/${name}?token={{token}}`, payload: {}, silent: true } as any, 'old').then(settled, settled);
    return settled;
  }

  async function settle () {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  }

  async function pollLock () {
    jest.advanceTimersByTime(LOCK_POLL_INTERVAL);
    await settle();
  }

  const countActions = (name: string) => (rootStore.dispatch as jest.Mock).mock.calls.filter(([action]) => action === name).length;

  function expectSignOut () {
    expect(countActions('user/logout')).toBe(1);
    expect((EventBus.$emit as jest.Mock).mock.calls.filter(([event]) => event === 'modal-show')).toEqual([['modal-show', 'modal-signup']]);
  }

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers('modern');
    Object.assign(state, { userTokenInvalidateLock: 0, userTokenInvalidated: null, userTokenInvalidateAttemptsCount: 0 });
    users.autoRefreshTokens = true;
  });

  afterEach(() => {
    jest.useRealTimers();
    delete users.autoRefreshTokens;
  });

  it('resolves a successful response that arrives while another request refreshes the token', async () => {
    const respond = holdResponses();
    const refresh = holdRefresh();
    const expired = send('expired');
    const change = send('change');

    respond['/expired?token=old'](unauthorized);
    await settle();
    respond['/change?token=old']({ code: 200, result: 'saved' });
    await settle();

    expect(change).toHaveBeenCalledWith(expect.objectContaining({ resultCode: 200, result: 'saved' }));
    expect(expired).not.toHaveBeenCalled();

    refresh.finish('new');
    await settle();
    await pollLock();
    respond['/expired?token=new']({ code: 200, result: 'retried' });
    await settle();

    expect(expired).toHaveBeenCalledTimes(1);
    expect(expired).toHaveBeenCalledWith(expect.objectContaining({ resultCode: 200, result: 'retried' }));
    expect(countActions('user/logout')).toBe(0);
  });

  it('retries every rejected request after one refresh', async () => {
    const respond = holdResponses();
    const refresh = holdRefresh();
    const requests = { first: send('first'), second: send('second') };

    for (const name of Object.keys(requests)) {
      respond[`/${name}?token=old`](unauthorized);
      await settle();
    }
    expect(requests.first).not.toHaveBeenCalled();
    expect(requests.second).not.toHaveBeenCalled();
    expect(countActions('user/refresh')).toBe(1);

    refresh.finish('new');
    await settle();
    await pollLock();

    for (const [name, settled] of Object.entries(requests)) {
      respond[`/${name}?token=new`]({ code: 200, result: name });
      await settle();
      expect(settled).toHaveBeenCalledWith(expect.objectContaining({ resultCode: 200, result: name }));
    }
  });

  it.each([
    ['returns no token', (refresh) => refresh.finish(null)],
    ['is rejected', (refresh) => refresh.fail(new Error('offline'))]
  ])('settles every request and signs out once when the refresh %s', async (_, endRefresh: (refresh: ReturnType<typeof holdRefresh>) => void) => {
    const respond = holdResponses();
    const refresh = holdRefresh();
    const [expired, lateExpired, lateSuccess] = [send('expired'), send('late-expired'), send('late-success')];

    respond['/expired?token=old'](unauthorized);
    await settle();
    endRefresh(refresh);
    await settle();
    respond['/late-expired?token=old'](unauthorized);
    respond['/late-success?token=old']({ code: 200, result: 'saved' });
    await settle();
    await pollLock();

    expect(expired).toHaveBeenCalledWith(expect.objectContaining({ code: 401 }));
    expect(lateExpired).toHaveBeenCalledWith(expect.objectContaining({ code: 401 }));
    expect(lateSuccess).toHaveBeenCalledWith(expect.objectContaining({ resultCode: 200, result: 'saved' }));
    expectSignOut();
  });

  it('settles a rejected request and signs out when the refresh attempts are exhausted', async () => {
    const respond = holdResponses();
    holdRefresh();
    state.userTokenInvalidateAttemptsCount = 1;
    const expired = send('expired');

    respond['/expired?token=old'](unauthorized);
    await settle();

    expect(expired).toHaveBeenCalledWith(expect.objectContaining({ code: 401 }));
    expect(countActions('user/refresh')).toBe(0);
    expectSignOut();
  });

  it('settles a rejected request and signs out when the token refresh is disabled', async () => {
    const respond = holdResponses();
    holdRefresh();
    users.autoRefreshTokens = false;
    const expired = send('expired');

    respond['/expired?token=old'](unauthorized);
    await settle();

    expect(expired).toHaveBeenCalledWith(expect.objectContaining({ code: 401 }));
    expect(countActions('user/refresh')).toBe(0);
    expectSignOut();
  });
});
