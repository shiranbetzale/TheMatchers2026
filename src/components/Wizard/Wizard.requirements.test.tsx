import React from 'react';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react-native';
import {useWizardFormState} from './useWizardFormState';
import {buildEditPayload, buildProfilePayload} from './Wizard.helpers';
import {getOptionSelectionValues} from '../../screens/Step1Screen/Step1Screen.helpers';
import Step2Screen from '../../screens/Step2Screen/Step2Screen';
import detailsFormArray from '../../utils/DetailsFormFields';
import matchFormArray from '../../utils/MatchFormFields';
import {isFormComplete} from '../../utils/formCompletion';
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

const open = async (profile: Record<string, unknown>, restoreToAvailable = false) => {
  mockParams = {mode: 'edit', profileId: 'p1', restoreToAvailable};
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
  ])(
    'keeps hasidut and tribe when community %i is chosen',
    async (id, label) => {
      const form = await open(noGender);
      await form.choose('zerem', id, label);

      expect(form.values()).toMatchObject({hasidut: 'גור', tribe: 'תימנים'});
      expect(form.sent()).toEqual({zerem: label});
    },
  );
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

describe('required checkbox groups', () => {
  const groups = (fields: typeof detailsFormArray) =>
    fields
      .filter(field => field.fieldType === 'checkbox')
      .map(field => field.id);

  // Every visible field filled, for a female candidate.
  const filled = (fields: typeof detailsFormArray) => ({
    ...Object.fromEntries(
      fields.map(field => [
        field.id,
        field.fieldType === 'checkbox'
          ? JSON.stringify([String(field.options![0].id)])
          : 'x',
      ]),
    ),
    gender: 'female',
    genderOptionId: '2',
  });

  it('covers all three steps: Step 3 has no checkbox group', () => {
    expect(groups(detailsFormArray)).toEqual(['education']);
    expect(groups(matchFormArray)).toHaveLength(9);
  });

  it.each([
    ...groups(detailsFormArray).map(id => [detailsFormArray, id] as const),
    ...groups(matchFormArray)
      .filter(id => id !== 'matchStatus')
      .map(id => [matchFormArray, id] as const),
  ])('blocks Next and Save without a selection (%#: %s)', (fields, id) => {
    expect(isFormComplete(fields, filled(fields))).toBe(true);
    expect(isFormComplete(fields, {...filled(fields), [id]: '[]'})).toBe(false);
  });

  it('requires a status selection too', () => {
    const values = {...filled(matchFormArray), matchStatus: ''};

    expect(isFormComplete(matchFormArray, values)).toBe(false);
  });

  it('does not count a selection whose option is hidden', () => {
    const maleCohen = {
      ...filled(matchFormArray),
      gender: 'male',
      genderOptionId: '1',
      isCohen: 'true',
      matchStatus: '["3"]',
    };

    expect(isFormComplete(matchFormArray, maleCohen)).toBe(false);
  });

  it('does not require a group that is not shown', () => {
    const male = {
      ...filled(matchFormArray),
      gender: 'male',
      genderOptionId: '1',
      matchBeardType: '',
      matchClothes: '',
      matchWhatWorks: '["3"]',
    };

    expect(isFormComplete(matchFormArray, male)).toBe(true);
  });

  it('accepts a switch answered either way or not touched', () => {
    for (const isSmoker of ['true', 'false', '']) {
      expect(
        isFormComplete(detailsFormArray, {
          ...filled(detailsFormArray),
          isSmoker,
        }),
      ).toBe(true);
    }
  });
});

describe('age and height preference ranges', () => {
  it('are not stored for a new candidate until chosen', async () => {
    mockParams = {};
    const {result} = await renderHook(() => useWizardFormState());
    await act(async () => {
      result.current.updateFormValue('age', '22');
      result.current.updateFormValue('hight', '1.66');
    });

    const payload = buildProfilePayload(result.current.formValues);

    expect(payload).not.toHaveProperty('matchRangeAges');
    expect(payload).not.toHaveProperty('matchRangeHeights');
  });

  it('keeps a saved range when the height changes', async () => {
    const form = await open({
      ...female,
      hight: '1.66',
      matchRangeHeights: [166, 176],
    });
    await act(async () => form.result.current.updateFormValue('hight', '1.70'));

    expect(form.sent()).toEqual({hight: '1.70'});
  });

  it('says a range is not saved, and saves the suggestion only on request', async () => {
    const onChange = jest.fn();
    await render(
      <Step2Screen
        values={{gender: 'female', genderOptionId: '2', age: '22'}}
        fieldErrors={{}}
        onChange={onChange}
        onChangeMany={jest.fn()}
      />,
    );

    expect(screen.getAllByText('rangeNotSaved')).toHaveLength(2);
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.press(screen.getAllByText('rangeSaveSuggested')[0]);

    expect(onChange).toHaveBeenCalledWith('matchRangeAges', '[22,32]');
  });
});

describe('matching ignores preferences the form does not show', () => {
  it.each([
    [
      {gender: 'female', matchZerem: 'litvish', matchHasidut: 'גור'},
      {hasidut: 'גור'},
    ],
    [{gender: 'female', matchTribe: 'תימנים'}, {tribe: 'תימנים'}],
    [{gender: 'male', matchBeardType: ['1']}, {beardType: '1'}],
    [{gender: 'male', matchClothes: ['1']}, {clothes: '1'}],
    [
      {gender: 'male', isCohen: 'true', matchStatus: ['3']},
      {status: 'divorced'},
    ],
    [
      {gender: 'female', status: 'divorced', matchIsWantCohen: 'false'},
      {isCohen: 'false'},
    ],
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

describe('ranges are required for a new candidate', () => {
  const ranges = matchFormArray.filter(field => field.fieldType === 'range');
  const chosen = {
    matchStatus: '["4"]',
    matchRangeAges: '[20,30]',
    matchRangeHeights: '[160,170]',
    matchCountOfChildren: '[0,2]',
  };

  it.each(['matchRangeAges', 'matchRangeHeights', 'matchCountOfChildren'])(
    'blocks Next until %s is chosen',
    id => {
      expect(isFormComplete(ranges, chosen)).toBe(true);
      expect(isFormComplete(ranges, {...chosen, [id]: ''})).toBe(false);
    },
  );
});

describe('editing a card with missing selections and ranges', () => {
  const sparse = {
    ...female,
    education: ['1'],
    matchStatus: ['4'],
  };
  const exempt = (values: Record<string, string>) =>
    JSON.parse(values.legacyEmptyFields);

  it('requires a fresh marital status when restoring from the archive', async () => {
    const form = await open({
      ...sparse,
      countOfChildren: 0,
      status: 'archived',
      maritalStatus: 'singleStatus',
      relationshipStatus: 'engaged',
    }, true);
    expect(form.result.current.isStepComplete(1)).toBe(false);
    await form.choose('status', 3, 'divorcedStatus');
    expect(form.result.current.isStepComplete(1)).toBe(true);
    expect(form.sent().maritalStatus).toBe('divorcedStatus');
  });

  it('does not require what the card never had', async () => {
    const form = await open(sparse);

    expect(exempt(form.values())).toEqual(
      expect.arrayContaining([
        'matchArea',
        'matchRangeAges',
        'matchRangeHeights',
        'matchCountOfChildren',
      ]),
    );
    // Text fields the card never had do not block it either.
    expect(form.result.current.isStepComplete(1)).toBe(true);
    expect(form.result.current.isStepComplete(2)).toBe(true);
    expect(form.sent()).toEqual({});
  });

  it('still requires a saved selection to stay selected', async () => {
    const form = await open(sparse);

    expect(exempt(form.values())).not.toContain('education');
    expect(exempt(form.values())).not.toContain('matchStatus');
    expect(
      isFormComplete(
        matchFormArray.filter(field => field.id === 'matchStatus'),
        {...form.values(), matchStatus: '[]'},
      ),
    ).toBe(false);
  });

  it('requires the children count once a change makes it apply', async () => {
    const form = await open({...female, matchStatus: ['1']});

    expect(exempt(form.values())).not.toContain('matchCountOfChildren');
  });

  it('still asks who the candidate is', async () => {
    const form = await open({...female, phone: ''});

    expect(form.result.current.isStepComplete(1)).toBe(false);
  });

  it('asks for a detail once a choice in this edit makes it apply', async () => {
    const form = await open({...female, countOfChildren: ''});

    await form.set({status: 'divorcedWithChildrenStatus', statusOptionId: '5'});

    expect(form.result.current.isStepComplete(1)).toBe(false);
  });

  it('shows a saved name of several words without splitting or resending it', async () => {
    const form = await open({...female, fullName: 'שרה לאה כהן'});

    expect(form.values()).toMatchObject({
      firstName: '',
      savedFullName: 'שרה לאה כהן',
    });
    expect(form.result.current.isStepComplete(1)).toBe(true);
    expect(form.sent()).toEqual({});
  });

  it('keeps a stale children count until what made it stale changes', async () => {
    const form = await open({
      ...noGender,
      gender: 'male',
      isCohen: 'true',
      matchStatus: ['1', '3'],
      matchCountOfChildren: [0, 2],
    });

    expect(form.sent()).toEqual({});

    await act(async () =>
      form.result.current.updateFormValue('matchStatus', '["1"]'),
    );

    expect(form.sent()).toMatchObject({matchCountOfChildren: ''});
  });

  it('lets a collaborator save despite missing details', async () => {
    const form = await open({...female, phone: ''});

    expect(form.result.current.isStepComplete(1)).toBe(false);
    expect(form.result.current.isStepComplete(1, {checkFields: false})).toBe(
      true,
    );
  });
});
