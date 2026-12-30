import {act, renderHook, waitFor} from '@testing-library/react-native';

const mockHas = jest.fn();
const mockSave = jest.fn();

jest.mock('../../components/LegalLinks/notificationConsentStorage', () => ({
  hasNotificationConsent: (...args: unknown[]) => mockHas(...args),
  saveNotificationConsent: (...args: unknown[]) => mockSave(...args),
}));

import {useNotificationConsent} from './useNotificationConsent';

describe('useNotificationConsent', () => {
  beforeEach(() => {
    mockHas.mockReset();
    mockSave.mockReset().mockResolvedValue(undefined);
  });

  it('requires consent when it was never accepted on this device', async () => {
    mockHas.mockResolvedValue(false);

    const {result} = await renderHook(() => useNotificationConsent(false));

    await waitFor(() => expect(result.current.isRequired).toBe(true));
    expect(result.current.canSubmit).toBe(false);

    await act(async () => {
      result.current.toggle();
    });

    expect(result.current.canSubmit).toBe(true);
    expect(mockSave).not.toHaveBeenCalled();

    await act(async () => {
      result.current.persistAfterAuth();
    });
    expect(mockSave).toHaveBeenCalledWith(false);
  });

  it('does not store consent when the user never completes sign-in', async () => {
    mockHas.mockResolvedValue(false);

    const {result} = await renderHook(() => useNotificationConsent(false));
    await waitFor(() => expect(result.current.isRequired).toBe(true));

    await act(async () => {
      result.current.toggle();
    });
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('hides the consent once it was accepted before', async () => {
    mockHas.mockResolvedValue(true);

    const {result} = await renderHook(() => useNotificationConsent(true));

    await waitFor(() => expect(mockHas).toHaveBeenCalledWith(true));
    expect(result.current.isRequired).toBe(false);
    expect(result.current.canSubmit).toBe(true);
  });
});
