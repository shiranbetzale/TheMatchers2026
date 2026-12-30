import {Option} from '../../utils/FormFields.type';
import {getRestoreStatusOptions} from './restoreStatusOptions';

const statusOptions: Option[] = [
  {id: 1, name: 'status', label: 'singleStatus'},
  {id: 2, name: 'status', label: 'widowedStatus'},
  {id: 3, name: 'status', label: 'divorcedStatus'},
  {id: 4, name: 'status', label: 'widowedWithChildrenStatus'},
  {id: 5, name: 'status', label: 'divorcedWithChildrenStatus'},
];

const labelsOf = (options: Option[]) => options.map(option => option.label);

describe('getRestoreStatusOptions', () => {
  it('shows only the "with children" statuses when there are children', () => {
    expect(labelsOf(getRestoreStatusOptions(statusOptions, '2'))).toEqual([
      'widowedWithChildrenStatus',
      'divorcedWithChildrenStatus',
    ]);
  });

  it('shows single, widowed and divorced when there are no children', () => {
    const expected = ['singleStatus', 'widowedStatus', 'divorcedStatus'];
    expect(labelsOf(getRestoreStatusOptions(statusOptions, '0'))).toEqual(expected);
    expect(labelsOf(getRestoreStatusOptions(statusOptions, ''))).toEqual(expected);
    expect(labelsOf(getRestoreStatusOptions(statusOptions, undefined))).toEqual(expected);
  });
});
