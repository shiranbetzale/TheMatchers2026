import {FormField} from '../FormFields.type';

export const styleSectionFields: FormField[] = [
  {
    id: 'hashkafa',
    text: 'worldviewLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {
        id: 1,
        name: 'hashkafa',
        label: 'religiousStatus',
        genderLabels: {
          male: 'religiousStatusMale',
          female: 'religiousStatusFemale',
        },
      },
      {
        id: 5,
        name: 'hashkafa',
        label: 'datiLeumiStatus',
        genderLabels: {
          male: 'datiLeumiStatusMale',
          female: 'datiLeumiStatusFemale',
        },
      },
      {
        id: 2,
        name: 'hashkafa',
        label: 'harediStatus',
        genderLabels: {
          male: 'harediStatusMale',
          female: 'harediStatusFemale',
        },
      },
      {
        id: 3,
        name: 'hashkafa',
        label: 'modernHarediStatus',
        genderLabels: {
          male: 'modernHarediStatusMale',
          female: 'modernHarediStatusFemale',
        },
      },
      {
        id: 4,
        name: 'hashkafa',
        label: 'baalTeshuvaStatus',
        genderLabels: {
          male: 'baalTeshuvaStatusMale',
          female: 'baalTeshuvaStatusFemale',
        },
      },
    ],
    collapseTitle: 'styleSection',
  },
  {
    id: 'hozerBitshoveAge',
    text: 'baalTeshuvaAgeQuestion',
    keyboardTypeOption: 'numeric',
    inputMode: 'numeric',
    onlyDigits: true,
    fieldType: 'input',
    condition: [{fieldId: 'hashkafa', value: '4'}],
    collapseTitle: 'styleSection',
  },
  {
    id: 'isGer',
    text: 'convertQuestion',
    fieldType: 'switch',
    collapseTitle: 'styleSection',
  },
];
