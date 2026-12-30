import {renderHook} from '@testing-library/react-native';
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

    expect(result.current.filteredPartnerSuggestions).toEqual(['Yoni']);
  });

  it('still excludes the child being edited itself', async () => {
    const {result} = await renderDraft('child-a', [
      sibling('child-a', 'Yoni', 'male'),
      sibling('child-b', 'Eli', 'male'),
    ]);

    expect(result.current.filteredPartnerSuggestions).toEqual(['Eli']);
  });
});
