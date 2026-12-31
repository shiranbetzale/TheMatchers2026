import {act, renderHook} from '@testing-library/react-native';
import {useWizardFormState} from './useWizardFormState';
import {buildEditPayload} from './Wizard.helpers';
import {getOptionSelectionValues} from '../../screens/Step1Screen/Step1Screen.helpers';
import {scoreOneWay} from '../../utils/matchScoring/scoreOneWay';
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

// A saved card with no gender and no community, but with answers that depend on them.
const noGender = {
  _id: 'p1',
  fullName: 'שרה כהן',
  phone: '0501234567',
  highSchoolName: 'תיכון',
  isCohen: 'false',
  hasidut: 'גור',
  tribe: 'תימנים',
  matchHasidut: 'ויזניץ',
  countOfChildren: '2',
};
const female = {
  ...noGender,
  gender: 'female',
  zerem: 'hasidic',
  matchZerem: 'hasidic',
};

const open = async (profile: Record<string, unknown>) => {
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
    values: () => result.current.formValues,
    set: (values: Record<string, string>) =>
      act(async () => result.current.updateFormValues(values)),
    // What Step 1 reports when an option of a selector is chosen.
    choose: (field: string, id: number, label: string) =>
      act(async () =>
        result.current.updateFormValues(
          getOptionSelectionValues(
            {id, name: field, label},
            result.current.formValues.genderOptionId,
          ),
        ),
      ),
    sent: () =>
      buildEditPayload(
        result.current.formValues,
        result.current.editBaseline!,
        result.current.userEdits.current,
      ),
  };
};

describe('choosing a value the card never had', () => {
  it('does not preselect a gender on a saved card without one', async () => {
    const form = await open(noGender);

    expect(form.values().gender).toBe('');
    expect(form.values().genderOptionId).toBeUndefined();
  });

  it.each([
    [1, 'male'],
    [2, 'female'],
  ])('keeps dependent answers when gender %i is chosen', async (id, label) => {
    const form = await open(noGender);
    await form.choose('gender', id, label);

    expect(form.values()).toMatchObject({
      highSchoolName: 'תיכון',
      countOfChildren: '2',
      isCohen: 'false',
    });
    expect(form.sent()).toEqual({gender: label});
  });

  it('keeps them when that first choice is then changed, before saving', async () => {
    const form = await open(noGender);
    await form.choose('gender', 2, 'female');
    await form.choose('gender', 1, 'male');

    expect(form.values().highSchoolName).toBe('תיכון');
    expect(form.sent()).toEqual({gender: 'male'});
  });

  it.each([
    [1, 'hasidic'],
    [2, 'litvish'],
    [3, 'sephardicCommunity'],
  ])('keeps hasidut and tribe when community %i is chosen', async (id, label) => {
    const form = await open(noGender);
    await form.choose('zerem', id, label);

    expect(form.values()).toMatchObject({hasidut: 'גור', tribe: 'תימנים'});
    expect(form.sent()).toEqual({zerem: label});
  });
});

describe('changing a saved gender or community and changing it back', () => {
  it('restores every dependent answer in the form', async () => {
    const form = await open(female);
    // An answer the card never had is empty either way.
    const answers = () =>
      Object.fromEntries(
        Object.entries(form.values()).filter(([, value]) => value !== ''),
      );
    const before = answers();

    await form.choose('gender', 1, 'male');
    expect(form.values().highSchoolName).toBe('');
    await form.choose('gender', 2, 'female');

    expect(answers()).toEqual(before);
    expect(form.sent()).toEqual({});
  });

  it('restores the community answers', async () => {
    const form = await open(female);

    await form.choose('zerem', 2, 'litvish');
    expect(form.values().hasidut).toBe('');
    await form.choose('zerem', 1, 'hasidic');

    expect(form.values().hasidut).toBe('גור');
    expect(form.sent()).toEqual({});
  });

  it('still clears them when the change is kept', async () => {
    const form = await open(female);
    await form.choose('gender', 1, 'male');

    expect(form.sent()).toMatchObject({gender: 'male', highSchoolName: ''});
  });
});

describe('matching ignores preferences the form does not show', () => {
  it.each([
    [{gender: 'female', matchZerem: 'litvish', matchHasidut: 'גור'}, {hasidut: 'גור'}],
    [{gender: 'female', matchTribe: 'תימנים'}, {tribe: 'תימנים'}],
    [{gender: 'male', matchBeardType: ['1']}, {beardType: '1'}],
    [{gender: 'male', matchClothes: ['1']}, {clothes: '1'}],
    [{gender: 'male', isCohen: 'true', matchStatus: ['3']}, {status: 'divorced'}],
    [{gender: 'female', status: 'divorced', matchIsWantCohen: 'false'}, {isCohen: 'false'}],
  ])('%j', (source, target) => {
    expect(scoreOneWay(source, target).score).toBe(0);
  });

  it('still counts the same preferences when they are shown', () => {
    expect(
      scoreOneWay(
        {gender: 'female', matchZerem: 'hasidic', matchHasidut: 'גור'},
        {hasidut: 'גור'},
      ).score,
    ).toBe(5);
  });
});
