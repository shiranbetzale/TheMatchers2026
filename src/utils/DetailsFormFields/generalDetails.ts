import {FormField} from '../FormFields.type';

export const generalDetailsFields: FormField[] = [
  {
    id: 'isStayInCurrentLocation',
    text: 'stayInCurrentCityQuestion',
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'isSmoker',
    text: 'smokerQuestion',
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'isHasDrivingLicense',
    text: 'drivingLicenseQuestion',
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'isCohen',
    text: 'cohenQuestion',
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'isVaccinatedCorona',
    text: 'covidVaccinatedQuestion',
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'isOrphan',
    text: 'orphanQuestion',
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'hasDivorcedParents',
    text: 'divorcedParentsQuestion',
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'zerem',
    text: 'communityLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'zerem', label: 'hasidic'},
      {id: 2, name: 'zerem', label: 'litvish'},
      {id: 3, name: 'zerem', label: 'sephardicCommunity'},
    ],
    collapseTitle: 'generalDetails',
  },
  {
    id: 'hasidut',
    text: 'hasidicGroupQuestion',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    condition: [{fieldId: 'zerem', value: '1'}],
    collapseTitle: 'generalDetails',
  },
  {
    id: 'tribe',
    text: 'ethnicCommunityQuestion',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    condition: [{fieldId: 'zerem', value: '3'}],
    collapseTitle: 'generalDetails',
  },
];
