import {act, renderHook} from '@testing-library/react-native';
import {useWizardFormState} from './useWizardFormState';
import {buildEditPayload} from './Wizard.helpers';
import api from '../../services/api';

let mockParams: Record<string, unknown> = {};

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({params: mockParams}),
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(() => Promise.resolve({id: 'u1'})),
}));

const saved = {
  _id: 'p1',
  fullName: 'שרה כהן',
  firstName: 'שרה',
  lastName: 'כהן',
  phone: '0501234567',
  gender: 'female',
  age: '22',
  hight: '1.66',
  maritalStatus: 'divorcedWithChildrenStatus',
  countOfChildren: '2',
  rabbiName: 'הרב לוי',
  zerem: 'hasidic',
  hasidut: 'גור',
  highSchoolName: 'תיכון',
  matchArea: ['1', '2'],
  matchIsWantCohen: 'true',
};

// Loads a saved card the way opening it for editing does.
const open = async (profile: Record<string, unknown> = saved) => {
  mockParams = {mode: 'edit', profileId: 'p1'};
  (api.get as jest.Mock).mockImplementation((url: string) =>
    Promise.resolve({
      data: url === '/api/profiles/p1' ? {profile} : {profiles: [], users: []},
    }),
  );
  const {result} = await renderHook(() => useWizardFormState());
  await act(async () => {});

  return {
    result,
    type: (id: string, value: string) =>
      act(async () => result.current.updateFormValue(id, value)),
    set: (values: Record<string, string>) =>
      act(async () => result.current.updateFormValues(values)),
    sent: () =>
      buildEditPayload(
        result.current.formValues,
        result.current.editBaseline!,
        result.current.userEdits.current,
      ),
  };
};

describe('what an edit sends', () => {
  it('sends nothing for an untouched card', async () => {
    const form = await open();

    expect(form.sent()).toEqual({});
  });

  it('sends only the field that changed', async () => {
    const form = await open();
    await form.type('rabbiName', 'הרב כהן');

    expect(form.sent()).toEqual({rabbiName: 'הרב כהן'});
  });

  describe('clearing', () => {
    it('sends an empty value for a field the person emptied', async () => {
      const form = await open();
      await form.type('rabbiName', '');

      expect(form.sent()).toEqual({rabbiName: ''});
    });

    it('sends an empty list when every box is unticked', async () => {
      const form = await open();
      await form.type('matchArea', '[]');

      expect(form.sent()).toEqual({matchArea: []});
    });

    it('sends nothing when the old value is typed back', async () => {
      const form = await open();
      await form.type('rabbiName', '');
      await form.type('rabbiName', 'הרב לוי');

      expect(form.sent()).toEqual({});
    });

    it('sends nothing for a field the card never had', async () => {
      const form = await open();
      await form.type('rabbiPhone', '0501111111');
      await form.type('rabbiPhone', '');
      await form.type('matchArea', '["1","2"]');

      expect(form.sent()).toEqual({});
    });
  });

  describe('age and height ranges', () => {
    it('are not saved for a card without them, even after a height change', async () => {
      const form = await open();
      await form.type('hight', '1.70');

      expect(form.sent()).toEqual({hight: '1.70'});
    });

    it('are saved once the person sets one', async () => {
      const form = await open();
      await form.type('matchRangeAges', '[24,28]');

      expect(form.sent()).toEqual({matchRangeAges: [24, 28]});
    });

    it('leave a saved range alone when nothing changed it', async () => {
      const form = await open({...saved, matchRangeAges: [30, 35]});

      expect(form.sent()).toEqual({});
    });
  });

  describe('dependent fields', () => {
    const toMale = {gender: 'male', genderOptionId: '1'};
    const toFemale = {gender: 'female', genderOptionId: '2'};
    const reset = {hasidut: '', highSchoolName: '', rabbiName: ''};

    it('keeps reset answers when the gender is changed and changed back', async () => {
      const form = await open();
      await form.set({...toMale, highSchoolName: '', matchStatus: ''});
      await form.set(toFemale);

      expect(form.sent()).toEqual({});
    });

    it('clears reset answers when the gender really changed', async () => {
      const form = await open();
      await form.set({...toMale, highSchoolName: ''});

      expect(form.sent()).toEqual({gender: 'male', highSchoolName: ''});
    });

    it('does not clear an unrelated field the form emptied', async () => {
      const form = await open();
      await form.set(reset);

      expect(form.sent()).toEqual({});
    });

    it('clears a dependent answer when its source changed', async () => {
      const form = await open();
      await form.set({zerem: 'litvish', zeremOptionId: '2', hasidut: ''});

      expect(form.sent()).toEqual({zerem: 'litvish', hasidut: ''});
    });

    it('keeps the value of a field that a status change only hides', async () => {
      const form = await open();
      await form.set({status: 'singleStatus', statusOptionId: '1'});

      expect(form.sent()).toEqual({
        status: 'singleStatus',
        maritalStatus: 'singleStatus',
      });
    });
  });

  it('sends the whole name when one part changes', async () => {
    const form = await open();
    await form.type('lastName', 'לוי');

    expect(form.sent()).toEqual({
      firstName: 'שרה',
      lastName: 'לוי',
      fullName: 'שרה לוי',
    });
  });

  it('leaves an unchanged relationship out', async () => {
    const form = await open({
      ...saved,
      relationshipStatus: 'married',
      partnerName: 'דוד',
    });
    await form.type('rabbiName', 'אחר');

    expect(form.sent()).toEqual({rabbiName: 'אחר'});
  });
});

describe('editing a card that has only a full name', () => {
  const legacy = (fullName: string) => ({
    ...saved,
    firstName: undefined,
    lastName: undefined,
    fullName,
  });

  it.each(['רחל', 'שרה לאה כהן'])(
    'saves an unrelated change without touching the name "%s"',
    async fullName => {
      const form = await open(legacy(fullName));
      await form.type('rabbiName', 'אחר');

      expect(form.sent()).toEqual({rabbiName: 'אחר'});
    },
  );

  it('renames a one-word card when a last name is added', async () => {
    const form = await open(legacy('רחל'));
    await form.type('lastName', 'לוי');

    expect(form.sent()).toEqual({
      firstName: 'רחל',
      lastName: 'לוי',
      fullName: 'רחל לוי',
    });
  });
});

