import {FormField} from '../FormFields.type';
import {cityOptions} from '../cityOptions';
import {getDateBefore} from '../generalFunction';
import {composeFullName, normalizeName} from '../personName';

export const personalDetailsFields: FormField[] = [
  // Read-only. Shown for a saved name that the two fields below do not yet
  // spell, so the user can copy it into them.
  {
    id: 'fullName',
    text: 'currentFullNameLabel',
    fieldType: 'input',
    isEditable: false,
    isOptional: true,
    isVisibleWhen: values =>
      Boolean(normalizeName(values.fullName)) &&
      normalizeName(values.fullName) !==
        composeFullName(values.firstName, values.lastName),
    collapseTitle: 'personalDetails',
  },
  {
    id: 'firstName',
    text: 'firstNameLabel',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    collapseTitle: 'personalDetails',
  },
  {
    id: 'lastName',
    text: 'lastNameLabel',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    collapseTitle: 'personalDetails',
  },
  {
    id: 'gender',
    text: 'genderLabel',
    options: [
      {id: 1, name: 'gender', label: 'male'},
      {id: 2, name: 'gender', label: 'female'},
    ],
    fieldType: 'radioButton',
    handlePress: () => {},
    collapseTitle: 'personalDetails',
  },
  {
    id: 'birthDate',
    text: 'birthDateGregorianLabel',
    fieldType: 'datePicker',
    maxDate: getDateBefore(18),
    collapseTitle: 'personalDetails',
  },
  {
    id: 'birthDateHe',
    text: 'birthDateHebrewLabel',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    isEditable: false,
    collapseTitle: 'personalDetails',
  },
  {
    id: 'age',
    text: 'ageLabel',
    keyboardTypeOption: 'numeric',
    fieldType: 'input',
    isEditable: false,
    collapseTitle: 'personalDetails',
  },
  {
    id: 'hight',
    text: 'heightLabel',
    keyboardTypeOption: 'default',
    inputMode: 'decimal',
    fieldType: 'input',
    collapseTitle: 'personalDetails',
  },
  {
    id: 'city',
    text: 'cityLabel',
    fieldType: 'autocomplete',
    options: cityOptions,
    autocompleteSource: 'israelCities',
    collapseTitle: 'personalDetails',
  },
  {
    id: 'status',
    text: 'statusLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {
        id: 1,
        name: 'status',
        label: 'singleStatus',
        genderLabels: {
          male: 'singleStatusMale',
          female: 'singleStatusFemale',
        },
      },
      {
        id: 2,
        name: 'status',
        label: 'widowedStatus',
        genderLabels: {
          male: 'widowedStatusMale',
          female: 'widowedStatusFemale',
        },
      },
      {
        id: 3,
        name: 'status',
        label: 'divorcedStatus',
        genderLabels: {
          male: 'divorcedStatusMale',
          female: 'divorcedStatusFemale',
        },
      },
      {
        id: 4,
        name: 'status',
        label: 'widowedWithChildrenStatus',
        genderLabels: {
          male: 'widowedWithChildrenStatusMale',
          female: 'widowedWithChildrenStatusFemale',
        },
      },
      {
        id: 5,
        name: 'status',
        label: 'divorcedWithChildrenStatus',
        genderLabels: {
          male: 'divorcedWithChildrenStatusMale',
          female: 'divorcedWithChildrenStatusFemale',
        },
      },
    ],
    collapseTitle: 'personalDetails',
  },
  {
    id: 'countOfChildren',
    text: 'childrenCountLabel',
    keyboardTypeOption: 'numeric',
    fieldType: 'input',
    condition: [
      {fieldId: 'status', value: '4'},
      {fieldId: 'status', value: '5'},
    ],
    collapseTitle: 'personalDetails',
  },
  {
    id: 'hasChildCustody',
    text: 'childCustodyQuestion',
    fieldType: 'switch',
    condition: [{fieldId: 'status', value: '5'}],
    collapseTitle: 'personalDetails',
  },
  {
    id: 'childCustody',
    text: 'childCustodyDetailsLabel',
    keyboardTypeOption: 'default',
    fieldType: 'input',
    condition: [{fieldId: 'hasChildCustody', value: 'true'}],
    collapseTitle: 'personalDetails',
  },
  {
    id: 'typeOfHeadCover',
    text: 'headCoverLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {
        id: 1,
        name: 'typeOfHeadCover',
        label: 'blackKippah',
        isShow: [{fieldId: 'gender', value: '1'}],
      },
      {
        id: 2,
        name: 'typeOfHeadCover',
        label: 'knittedKippah',
        isShow: [{fieldId: 'gender', value: '1'}],
      },
      {
        id: 3,
        name: 'typeOfHeadCover',
        label: 'scarf',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
      {
        id: 4,
        name: 'typeOfHeadCover',
        label: 'wig',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
      {
        id: 5,
        name: 'typeOfHeadCover',
        label: 'scarfAndWig',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
      {
        id: 6,
        name: 'typeOfHeadCover',
        label: 'halfCover',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
    ],
    collapseTitle: 'personalDetails',
  },
];
