import matchFormArray from './index';
import {isFieldVisible} from '../formCompletion';

const childrenField = matchFormArray.find(f => f.id === 'matchCountOfChildren');

describe('partner children-count field', () => {
  it('sits directly after the partner status field', () => {
    const index = matchFormArray.findIndex(f => f.id === 'matchCountOfChildren');
    expect(matchFormArray[index - 1].id).toBe('matchStatus');
  });

  it.each(['2', '3', '4', '5'])('opens for widowed/divorced status option %s', statusId => {
    expect(
      isFieldVisible(childrenField, {matchStatusOptionId: statusId, matchStatus: 'x'}, matchFormArray),
    ).toBe(true);
  });

  it.each(['1'])('stays closed for single status option %s', statusId => {
    expect(
      isFieldVisible(childrenField, {matchStatusOptionId: statusId, matchStatus: 'x'}, matchFormArray),
    ).toBe(false);
  });
});
