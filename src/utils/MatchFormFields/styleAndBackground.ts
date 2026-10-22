import {FormField} from '../FormFields.type';

export const styleAndBackgroundFields: FormField[] = [
  {
    id: 'matchHashkafa',
    text: 'worldview',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {
        id: 1,
        name: 'matchHashkafa',
        label: 'religious',
        genderLabels: {
          male: 'religiousStatusMale',
          female: 'religiousStatusFemale',
        },
      },
      {
        id: 5,
        name: 'matchHashkafa',
        label: 'datiLeumi',
        genderLabels: {
          male: 'datiLeumiStatusMale',
          female: 'datiLeumiStatusFemale',
        },
      },
      {
        id: 2,
        name: 'matchHashkafa',
        label: 'haredi',
        genderLabels: {
          male: 'harediStatusMale',
          female: 'harediStatusFemale',
        },
      },
      {
        id: 3,
        name: 'matchHashkafa',
        label: 'modernHaredi',
        genderLabels: {
          male: 'modernHarediStatusMale',
          female: 'modernHarediStatusFemale',
        },
      },
      {
        id: 4,
        name: 'matchHashkafa',
        label: 'baalTeshuva',
        genderLabels: {
          male: 'baalTeshuvaStatusMale',
          female: 'baalTeshuvaStatusFemale',
        },
      },
    ],
    collapseTitle: 'styleSection',
  },
  {
    id: 'matchZerem',
    text: 'community',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchZerem', label: 'hasidic'},
      {id: 2, name: 'matchZerem', label: 'litvish'},
      {id: 3, name: 'matchZerem', label: 'sephardic'},
    ],
    collapseTitle: 'additionalDetails',
  },
  {
    id: 'matchHasidut',
    text: 'hasidicGroupQuestion',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    collapseTitle: 'additionalDetails',
    condition: [{fieldId: 'matchZerem', value: '1'}],
  },
  {
    id: 'matchTribe',
    text: 'preferredEthnicCommunityQuestion',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    collapseTitle: 'additionalDetails',
    condition: [{fieldId: 'matchZerem', value: '3'}],
  },
];
