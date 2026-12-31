import detailsFormArray from '../DetailsFormFields';
import {getVisibleFields} from '.';

const custodyFieldIds = (status: string) =>
  getVisibleFields(
    detailsFormArray,
    {status, hasChildCustody: 'true', childCustody: 'weekends'},
    detailsFormArray,
  )
    .map(field => field.id)
    .filter(id => id === 'hasChildCustody' || id === 'childCustody');

describe('child custody fields', () => {
  it('are shown for a divorced candidate with children', () => {
    expect(custodyFieldIds('divorcedWithChildrenStatus')).toEqual([
      'hasChildCustody',
      'childCustody',
    ]);
  });

  it.each(['widowedStatus', 'widowedWithChildrenStatus'])(
    'are hidden for %s even with an earlier answer',
    status => {
      expect(custodyFieldIds(status)).toEqual([]);
    },
  );
});
