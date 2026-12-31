import {act, renderHook, waitFor} from '@testing-library/react-native';
import api from '../../services/api';
import {useDuplicateCandidateCheck} from './useDuplicateCandidateCheck';

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn()},
}));

const mockGet = api.get as jest.Mock;

type Args = {fullName: string; phone: string; isEnabled?: boolean};

const setup = (initial: Args) =>
  renderHook(
    (props: Args) => useDuplicateCandidateCheck({isEnabled: true, ...props}),
    {initialProps: initial},
  );

// Rerenders with new props, inside act.
const changeProps = async (
  rerender: (props: Args) => unknown,
  props: Args,
) => {
  await act(async () => {
    await rerender(props);
  });
};

// Lets the debounce (400 ms) pass without fake timers.
const waitPastDebounce = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 600));
  });

describe('useDuplicateCandidateCheck', () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  test('asks the server once name and a full phone number are filled', async () => {
    mockGet.mockResolvedValue({data: {exists: true}});
    const {result} = await setup({fullName: 'רחל לוי', phone: '050-000-0500'});

    await waitFor(() => expect(result.current).toBe(true));

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith(
      '/api/profiles/duplicate-check',
      expect.objectContaining({
        params: {fullName: 'רחל לוי', phone: '050-000-0500'},
        skipLoader: true,
        silentNetworkError: true,
      }),
    );
  });

  test('does not ask while the phone number is incomplete or the name is empty', async () => {
    const {rerender} = await setup({fullName: 'רחל לוי', phone: '05000'});
    await waitPastDebounce();
    await changeProps(rerender, {fullName: '', phone: '0500000500'});
    await waitPastDebounce();

    expect(mockGet).not.toHaveBeenCalled();
  });

  test('does nothing when the check is disabled, as in edit mode', async () => {
    await setup({fullName: 'רחל לוי', phone: '0500000500', isEnabled: false});
    await waitPastDebounce();

    expect(mockGet).not.toHaveBeenCalled();
  });

  test('waits for typing to stop, asking only for the final values', async () => {
    mockGet.mockResolvedValue({data: {exists: false}});
    const {rerender} = await setup({fullName: 'רחל', phone: '0500000500'});
    await changeProps(rerender, {fullName: 'רחל ל', phone: '0500000500'});
    await changeProps(rerender, {fullName: 'רחל לוי', phone: '0500000500'});
    await waitPastDebounce();

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet.mock.calls[0][1].params.fullName).toBe('רחל לוי');
  });

  test('a failed check shows no warning, since the server checks again on save', async () => {
    mockGet.mockRejectedValue(new Error('network down'));
    const {result} = await setup({fullName: 'רחל לוי', phone: '0500000500'});

    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    await waitPastDebounce();

    expect(result.current).toBe(false);
  });

  test('clears the warning as soon as the name changes to another candidate', async () => {
    mockGet.mockResolvedValueOnce({data: {exists: true}});
    const {result, rerender} = await setup({fullName: 'רחל לוי', phone: '0500000500'});
    await waitFor(() => expect(result.current).toBe(true));

    await changeProps(rerender, {fullName: 'שרה כהן', phone: '0500000500'});

    expect(result.current).toBe(false);
  });
});
