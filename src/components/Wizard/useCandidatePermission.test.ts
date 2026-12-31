import {act, renderHook} from '@testing-library/react-native';
import {useCandidatePermission} from './useCandidatePermission';

describe('useCandidatePermission', () => {
  it('starts unconfirmed and toggles', async () => {
    const hook = await renderHook(() => useCandidatePermission());
    expect(hook.result.current.hasCandidatePermission).toBe(false);

    await act(async () => hook.result.current.toggleCandidatePermission());
    expect(hook.result.current.hasCandidatePermission).toBe(true);

    await act(async () => hook.result.current.toggleCandidatePermission());
    expect(hook.result.current.hasCandidatePermission).toBe(false);
  });

  it('a confirmation does not carry over to the next candidate', async () => {
    const hook = await renderHook(() => useCandidatePermission());

    // First candidate: confirmed, then submitted.
    await act(async () => hook.result.current.toggleCandidatePermission());
    expect(hook.result.current.hasCandidatePermission).toBe(true);

    // "Register another candidate" resets the confirmation.
    await act(async () => hook.result.current.resetCandidatePermission());
    expect(hook.result.current.hasCandidatePermission).toBe(false);

    // The second candidate must be confirmed on its own.
    await act(async () => hook.result.current.toggleCandidatePermission());
    expect(hook.result.current.hasCandidatePermission).toBe(true);
  });
});
