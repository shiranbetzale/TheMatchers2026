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
    id: 'matchRangeHeights',
    text: 'heightRange',
    fieldType: 'range',
    minRange: 120,
    maxRange: 200,
    step: 1,
    collapseTitle: 'generalDetails',
  },
];
