import {act, renderHook, waitFor} from '@testing-library/react-native';
import {useStep1DraftSync} from './useStep1DraftSync';
import {getNewCandidateDefaultValues} from '../../components/Wizard/Wizard.helpers';
import {getSessionUser} from '../../services/session';
import {
  loadCandidateWizardDraft,
  saveCandidateWizardDraft,
} from '../../services/wizardDraft';

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(() => Promise.resolve(null)),
}));

jest.mock('../../services/wizardDraft', () => ({
  loadCandidateWizardDraft: jest.fn(() => Promise.resolve(null)),
  saveCandidateWizardDraft: jest.fn(() => Promise.resolve()),
}));

const ACCOUNT_PHONE = '0501112233';

type Values = Record<string, string>;

// Starts from the real new-candidate form state, as the wizard does.
const defaultValues = (): Values => getNewCandidateDefaultValues();

const mountedHooks: Array<{unmount: () => void}> = [];

const setup = async (initialValues: Values, isEnabled = true) => {
  const onChangeMany = jest.fn();
  const hook = await renderHook(
    (props: {values: Values}) =>
      useStep1DraftSync({
        values: props.values,
        onChangeMany,
        isEnabled,
      }),
    {initialProps: {values: initialValues}},
  );
  mountedHooks.push(hook);
  return {hook, onChangeMany};
};

// Lets a test hold the draft load open and resolve it at a chosen moment. The
// implementation is replaced for every test by beforeEach, so no queued value
// can leak from one test into the next.
const deferredDraft = () => {
  let resolveDraft: (value: Values | null) => void = () => undefined;
  (loadCandidateWizardDraft as jest.Mock).mockImplementation(
    () =>
      new Promise<Values | null>(resolve => {
        resolveDraft = resolve;
      }),
  );
  return (value: Values | null) => resolveDraft(value);
};

describe('useStep1DraftSync', () => {
  afterEach(() => {
    // A hook left mounted with a pending draft load would leak into later tests.
    mountedHooks.splice(0).forEach(hook => hook.unmount());
  });

  beforeEach(() => {
    jest.clearAllMocks();
    (loadCandidateWizardDraft as jest.Mock).mockImplementation(() =>
      Promise.resolve(null),
    );
    (getSessionUser as jest.Mock).mockResolvedValue({
      id: 'account-1',
      phone: ACCOUNT_PHONE,
    });
  });

  it('starts with a blank phone even when the account has a number', async () => {
    const {onChangeMany} = await setup(defaultValues());

    await waitFor(() => expect(saveCandidateWizardDraft).toHaveBeenCalled());
    expect(onChangeMany).not.toHaveBeenCalled();
    expect((saveCandidateWizardDraft as jest.Mock).mock.calls[0][0].phone).toBeFalsy();
  });

  it.each([
    [undefined, ''],
    ['1', ACCOUNT_PHONE],
  ])('distinguishes legacy prefill from manual input (marker %s)', async (marker, phone) => {
    (loadCandidateWizardDraft as jest.Mock).mockResolvedValueOnce({
      firstName: 'שרה',
      phone: ACCOUNT_PHONE,
      matcherPhone: '0509999999',
      draftManualPhone: marker,
    });
    const {onChangeMany} = await setup(defaultValues());

    await waitFor(() =>
      expect(onChangeMany).toHaveBeenCalledWith({firstName: 'שרה', phone}),
    );
  });

  it('restores the unfinished draft when the form only holds default values', async () => {
    (loadCandidateWizardDraft as jest.Mock).mockResolvedValueOnce({
      fullName: 'טיוטה',
      gender: 'female',
      phone: '0509998877',
    });

    const {onChangeMany} = await setup(defaultValues());

    await waitFor(() =>
      expect(onChangeMany).toHaveBeenCalledWith({
        fullName: 'טיוטה',
        gender: 'female',
        phone: '0509998877',
      }),
    );
  });

  it('does not treat the default gender as typed input', async () => {
    const values = defaultValues();
    expect(values.gender).toBe('male');
    (loadCandidateWizardDraft as jest.Mock).mockResolvedValueOnce({
      fullName: 'טיוטה',
    });

    const {onChangeMany} = await setup(values);

    await waitFor(() =>
      expect(onChangeMany).toHaveBeenCalledWith({
        fullName: 'טיוטה',
        phone: '',
      }),
    );
  });

  it('keeps a phone typed before the draft loaded instead of the draft phone', async () => {
    const resolveDraft = deferredDraft();
    const {hook, onChangeMany} = await setup(defaultValues());

    await hook.rerender({values: {...defaultValues(), phone: '0507777777'}});
    await act(async () => {
      resolveDraft({fullName: 'טיוטה', phone: '0509998877'});
    });

    await waitFor(() =>
      expect(onChangeMany).toHaveBeenCalledWith({
        fullName: 'טיוטה',
        phone: '0507777777',
      }),
    );
  });

  it('does not overwrite fields the candidate typed before the draft loaded', async () => {
    const resolveDraft = deferredDraft();
    const {hook, onChangeMany} = await setup(defaultValues());

    await hook.rerender({values: {...defaultValues(), fullName: 'הקלדתי'}});
    await act(async () => {
      resolveDraft({fullName: 'טיוטה'});
    });

    await waitFor(() => expect(saveCandidateWizardDraft).toHaveBeenCalled());
    expect(onChangeMany).not.toHaveBeenCalled();
    expect(saveCandidateWizardDraft).toHaveBeenLastCalledWith(
      expect.objectContaining({fullName: 'הקלדתי'}),
    );
  });

  it('does not save the empty starting form before the draft has loaded', async () => {
    const resolveDraft = deferredDraft();
    await setup(defaultValues());

    await new Promise(resolve => setTimeout(resolve, 0));
    expect(saveCandidateWizardDraft).not.toHaveBeenCalled();

    await act(async () => {
      resolveDraft({fullName: 'טיוטה', phone: '0509998877'});
    });

    await waitFor(() => expect(saveCandidateWizardDraft).toHaveBeenCalled());
    expect(saveCandidateWizardDraft).not.toHaveBeenCalledWith(
      expect.objectContaining({fullName: ''}),
    );
  });

  it('keeps restoring when the form re-renders while the draft is loading', async () => {
    const resolveDraft = deferredDraft();
    const {hook, onChangeMany} = await setup(defaultValues());

    await hook.rerender({values: {...defaultValues()}});
    await hook.rerender({values: {...defaultValues(), gender: 'male'}});
    await act(async () => {
      resolveDraft({fullName: 'טיוטה', phone: '0509998877'});
    });

    await waitFor(() =>
      expect(onChangeMany).toHaveBeenCalledWith({
        fullName: 'טיוטה',
        phone: '0509998877',
      }),
    );
  });

  it('leaves the phone empty when a name was already typed', async () => {
    const {onChangeMany} = await setup({...defaultValues(), fullName: 'הקלדתי'});

    await waitFor(() => expect(saveCandidateWizardDraft).toHaveBeenCalled());
    expect(onChangeMany).not.toHaveBeenCalled();
    expect(loadCandidateWizardDraft).not.toHaveBeenCalled();
  });

  it('saves the account draft while a new candidate is being filled', async () => {
    await setup({
      ...defaultValues(),
      fullName: 'מועמד חדש',
      phone: ACCOUNT_PHONE,
    });

    await waitFor(() =>
      expect(saveCandidateWizardDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'מועמד חדש',
          phone: ACCOUNT_PHONE,
        }),
      ),
    );
  });

  it('never reads, fills or saves drafts while a saved candidate is edited', async () => {
    const {onChangeMany} = await setup(
      {fullName: 'נערך', phone: '0501000000'},
      false,
    );

    await new Promise(resolve => setTimeout(resolve, 0));

    expect(loadCandidateWizardDraft).not.toHaveBeenCalled();
    expect(saveCandidateWizardDraft).not.toHaveBeenCalled();
    expect(onChangeMany).not.toHaveBeenCalled();
  });
});

describe('ranges in a restored draft', () => {
  const draft = {
    age: '22',
    hight: '1.66',
    matchRangeAges: '[22,32]',
    matchRangeHeights: '[150,180]',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (getSessionUser as jest.Mock).mockResolvedValue(null);
  });

  const restore = async (saved: Values) => {
    (loadCandidateWizardDraft as jest.Mock).mockResolvedValue(saved);
    const {onChangeMany} = await setup(defaultValues());
    await waitFor(() => expect(onChangeMany).toHaveBeenCalled());

    return onChangeMany.mock.calls[0][0];
  };

  it('restores the merged education checkbox in both steps', async () => {
    const restored = await restore({
      education: '["6","3"]',
      matchEducation: '["5"]',
      draftRangesChosen: '1',
    });

    expect(restored.education).toBe('["3"]');
    expect(restored.matchEducation).toBe('["3"]');
  });

  it('drops a suggested range an earlier version wrote, and keeps others', async () => {
    const restored = await restore(draft);

    expect(restored).not.toHaveProperty('matchRangeAges');
    expect(restored.matchRangeHeights).toBe('[150,180]');
  });

  it('keeps a range chosen in this version, even when it equals the suggestion', async () => {
    const restored = await restore({...draft, draftRangesChosen: '1'});

    expect(restored.matchRangeAges).toBe('[22,32]');
    expect(restored).not.toHaveProperty('draftRangesChosen');
  });

  it('restores the draft again when the form is started over', async () => {
    const onChangeMany = jest.fn();
    const hook = await renderHook(
      (props: {values: Values; resetKey: number}) =>
        useStep1DraftSync({
          values: props.values,
          onChangeMany,
          isEnabled: true,
          resetKey: props.resetKey,
        }),
      {initialProps: {values: defaultValues(), resetKey: 1}},
    );
    mountedHooks.push(hook);

    const typed = {...defaultValues(), firstName: 'טיוטה'};
    await hook.rerender({values: typed, resetKey: 1});
    await waitFor(() =>
      expect(saveCandidateWizardDraft).toHaveBeenLastCalledWith(
        expect.objectContaining({firstName: 'טיוטה'}),
      ),
    );

    (loadCandidateWizardDraft as jest.Mock).mockResolvedValue({
      firstName: 'טיוטה',
    });
    (saveCandidateWizardDraft as jest.Mock).mockClear();
    const resolved = deferredDraft();

    // The reset is announced before the form is emptied.
    await hook.rerender({values: typed, resetKey: 2});
    await hook.rerender({values: defaultValues(), resetKey: 2});

    expect(saveCandidateWizardDraft).not.toHaveBeenCalled();
    await act(async () => resolved({firstName: 'טיוטה'}));

    expect(onChangeMany).toHaveBeenCalledWith(
      expect.objectContaining({firstName: 'טיוטה'}),
    );
  });
});
