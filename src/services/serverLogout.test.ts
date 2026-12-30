import api from './api';
import {endServerSession} from './serverLogout';

jest.mock('./api', () => ({__esModule: true, default: {post: jest.fn()}}));

const mockedPost = api.post as jest.Mock;
const offline = Object.assign(new Error('Network Error'), {response: undefined});
const rejected = Object.assign(new Error('Unauthorized'), {response: {status: 401}});

beforeEach(() => {
  jest.clearAllMocks();
});

test('a reachable server ends the session', async () => {
  mockedPost.mockResolvedValueOnce({});
  await expect(endServerSession('session-1')).resolves.toBe(true);
  expect(mockedPost).toHaveBeenCalledWith(
    '/api/auth/logout',
    {},
    expect.objectContaining({headers: {Authorization: 'Bearer session-1'}}),
  );
});

test('a token the server already refused counts as ended', async () => {
  mockedPost.mockRejectedValueOnce(rejected);
  await expect(endServerSession('session-1')).resolves.toBe(true);
});

test('an offline sign-out is reported as not ended', async () => {
  mockedPost.mockRejectedValueOnce(offline);
  await expect(endServerSession('session-1')).resolves.toBe(false);
});
