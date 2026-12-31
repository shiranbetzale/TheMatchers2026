import {act, renderHook} from '@testing-library/react-native';
import {useRelationshipDraft} from './useRelationshipDraft';

jest.mock('../../utils/LanguageProvider', () => ({
  useLanguage: () => ({t: (key: string) => key, isRTL: true}),
}));

jest.mock('../../utils/MessageProvider', () => ({
  useMessage: () => ({showMessage: jest.fn()}),
}));

const SHARED_PHONE = '0501234567';

const sibling = (id: string, fullName: string, gender: string, phone = SHARED_PHONE) => ({
  _id: id,
  fullName,
  gender,
  phone,
  relationshipStatus: '',
  assignedMatchmaker: '',
});

describe('useRelationshipDraft partner suggestions', () => {
  const formValues = {gender: 'female', phone: SHARED_PHONE} as any;

  const renderDraft = (editProfileId: string, profilesCache: any[]) =>
    renderHook(() =>
      useRelationshipDraft({
        formValues,
        updateFormValues: jest.fn(),
        editProfileId,
        profilesCache,
      }),
    );

  it('does not hide a child that shares the phone number with the child being edited', async () => {
    const {result} = await renderDraft('child-a', [
      sibling('child-a', 'Dana', 'female'),
      sibling('child-b', 'Yoni', 'male'),
    ]);

    expect(result.current.filteredPartnerSuggestions.map(s => s.name)).toEqual(['Yoni']);
  });

  it('allows the current fiancé and excludes a partner linked elsewhere', async () => {
    const {result} = await renderDraft('current', [
      {
        ...sibling('partner', 'David', 'male'),
        partnerProfileId: 'current',
        relationshipStatus: 'engaged',
      },
      {...sibling('other', 'Eli', 'male'), partnerProfileId: 'third'},
    ]);

    expect(result.current.filteredPartnerSuggestions.map(s => s.name)).toEqual(['David']);
  });

  it('still excludes the child being edited itself', async () => {
    const {result} = await renderDraft('child-a', [
      sibling('child-a', 'Yoni', 'male'),
      sibling('child-b', 'Eli', 'male'),
    ]);

    expect(result.current.filteredPartnerSuggestions.map(s => s.name)).toEqual(['Eli']);
  });

  const namesakes = [
    {...sibling('first', 'David Levi', 'male', '0501111111'), age: 24, city: 'Haifa'},
    {...sibling('second', 'David Levi', 'male', '0502222222'), age: 29, city: 'Elad'},
  ];

  it('links the chosen one of two candidates with the same name', async () => {
    const {result} = await renderDraft('current', namesakes);

    expect(result.current.filteredPartnerSuggestions.map(s => s.label)).toEqual([
      'David Levi (24, Haifa)',
      'David Levi (29, Elad)',
    ]);
    for (const id of ['first', 'second']) {
      await act(async () => result.current.selectPartner(id));
      expect(result.current.relationshipDraft.partnerProfileId).toBe(id);
      expect(result.current.relationshipDraft.partnerName).toBe('David Levi');
    }
  });

  it('records a typed name as external and never links a profile by name', async () => {
    const {result} = await renderDraft('current', namesakes);

    await act(async () => result.current.typePartnerName('David Levi'));

    expect(result.current.relationshipDraft.partnerProfileId).toBe('');
    expect(result.current.relationshipDraft.partnerOutsideApp).toBe('true');
  });

  it('keeps the saved link when its name is typed back', async () => {
    const saved = {
      gender: 'female',
      partnerName: 'Dan',
      partnerProfileId: 'dan',
    } as any;
    const {result} = await renderHook(() =>
      useRelationshipDraft({
        formValues: saved,
        updateFormValues: jest.fn(),
        editProfileId: 'current',
        profilesCache: [],
      }),
    );

    await act(async () => result.current.typePartnerName('Da'));
    expect(result.current.relationshipDraft.partnerProfileId).toBe('');
    await act(async () => result.current.typePartnerName('Dan'));
    expect(result.current.relationshipDraft.partnerProfileId).toBe('dan');
    expect(result.current.relationshipDraft.partnerOutsideApp).toBe('false');
  });
});
