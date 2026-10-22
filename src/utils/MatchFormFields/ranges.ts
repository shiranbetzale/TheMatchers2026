import {FormField} from '../FormFields.type';

export const rangeFields: FormField[] = [
  {
    id: 'matchRangeAges',
    text: 'ageRange',
    fieldType: 'range',
    minRange: 18,
    maxRange: 90,
    step: 1,
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchCountOfChildren',
    text: 'maxChildren',
    fieldType: 'range',
    minRange: 0,
    maxRange: 10,
    step: 1,
    condition: [
      {fieldId: 'matchStatus', value: '4'},
      {fieldId: 'matchStatus', value: '5'},
    ],
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchRangeHeights',
    text: 'heightRange',
    fieldType: 'range',
    minRange: 120,
    maxRange: 200,
    step: 1,
    collapseTitle: 'generalDetails',
  },
];
