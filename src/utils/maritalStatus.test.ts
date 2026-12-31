import {getMaritalStatusId} from './maritalStatus';
import {scoreOneWay} from './matchScoring/scoreOneWay';

describe('marital status of a card', () => {
  it.each([
    [{maritalStatus: 'singleStatus', status: 'active'}, '1'],
    [{maritalStatus: 'widowerWithChildren', status: 'archived'}, '4'],
    [{maritalStatus: 'divorcedStatusFemale'}, '3'],
    [{status: 'divorced'}, '3'],
    [{maritalStatus: 'active', status: 'single'}, '1'],
    [{maritalStatus: 'unknown', status: '5'}, '5'],
    [{status: 'active'}, ''],
    [{status: 'archived'}, ''],
    [{}, ''],
  ])('%j is "%s"', (profile, id) => {
    expect(getMaritalStatusId(profile)).toBe(id);
  });
});

describe('status and children points', () => {
  const source = {
    gender: 'male',
    matchStatus: ['1', '5'],
    matchCountOfChildren: [0, 3],
  };

  it.each([
    ['restored from the archive', {status: 'active', maritalStatus: 'singleStatus'}, 14],
    ['unlinked from a partner', {status: 'active', maritalStatus: 'single', partnerProfileId: ''}, 14],
    ['a legacy card with only status', {status: 'singleStatus'}, 14],
    [
      'restored, with children',
      {status: 'active', maritalStatus: 'divorcedWithChildrenStatus', countOfChildren: 2},
      22,
    ],
    ['a card with only a lifecycle value', {status: 'active', countOfChildren: 2}, 0],
  ])('scores a card %s', (_, target, score) => {
    expect(scoreOneWay(source, target).score).toBe(score);
  });
});
