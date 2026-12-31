import matchFormArray from './index';
import {isFieldVisible, isFormComplete} from '../formCompletion';
import {isChildrenCountApplicable} from './childrenCount';
import {scoreOneWay} from '../matchScoring/scoreOneWay';

const childrenField = matchFormArray.find(f => f.id === 'matchCountOfChildren');
const selected = (...ids) => JSON.stringify(ids);
const isShown = values => isFieldVisible(childrenField, values, matchFormArray);

describe('partner children-count field', () => {
  it('sits directly after the partner status field', () => {
    const index = matchFormArray.findIndex(f => f.id === 'matchCountOfChildren');
    expect(matchFormArray[index - 1].id).toBe('matchStatus');
  });

  it.each([['4'], ['5'], ['4', '5'], ['1', '4'], ['2', '3', '5']])(
    'opens when the selection includes a "with children" status: %j',
    (...ids) => {
      expect(isShown({matchStatus: selected(...ids)})).toBe(true);
      expect(isChildrenCountApplicable({matchStatus: ids})).toBe(true);
    },
  );

  it.each([[], ['1'], ['2'], ['3'], ['1', '2', '3']])(
    'stays closed without one: %j',
    (...ids) => {
      expect(isShown({matchStatus: selected(...ids)})).toBe(false);
      expect(isChildrenCountApplicable({matchStatus: ids})).toBe(false);
    },
  );

  it('does not count a status that is hidden from a male Cohen', () => {
    const cohen = {matchStatus: selected('5'), genderOptionId: '1', isCohen: 'true'};

    expect(isShown(cohen)).toBe(false);
    expect(
      isChildrenCountApplicable({matchStatus: ['5'], gender: 'male', isCohen: true}),
    ).toBe(false);
  });

  it('has to be chosen while it is shown, and only then', () => {
    const complete = matchStatus =>
      isFormComplete(
        [childrenField],
        {matchStatus, matchCountOfChildren: ''},
      );

    expect(complete(selected('4'))).toBe(false);
    expect(complete(selected('1'))).toBe(true);
  });
});

describe('children count in the match score', () => {
  const target = {status: 'widowedWithChildrenStatus', countOfChildren: 2};
  const score = (matchStatus, matchCountOfChildren) =>
    scoreOneWay({matchStatus, matchCountOfChildren}, target).score;
  const childrenPoints = matchStatus =>
    score(matchStatus, [0, 3]) - score(matchStatus);

  it('counts when a "with children" status is selected', () => {
    expect(childrenPoints(['2', '4'])).toBeGreaterThan(0);
  });

  it.each([[[]], [['1', '2', '3']]])(
    'ignores a leftover count for the selection %j',
    matchStatus => {
      expect(childrenPoints(matchStatus)).toBe(0);
    },
  );
});
