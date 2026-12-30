import {FormField} from '../FormFields.type';

export const generalPreferenceFields: FormField[] = [
  {
    id: 'matchArea',
    text: 'partnerResidentialArea',
    genderTextLabels: {
      male: 'partnerResidentialAreaMale',
      female: 'partnerResidentialAreaFemale',
    },
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchArea', label: 'centralArea'},
      {id: 2, name: 'matchArea', label: 'southernArea'},
      {id: 3, name: 'matchArea', label: 'northernArea'},
      {id: 4, name: 'matchArea', label: 'jerusalemArea'},
      {id: 5, name: 'matchArea', label: 'shfelaArea'},
    ],
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchTypeOfPhone',
    text: 'phoneTypeLabel',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchTypeOfPhone', label: 'kosherPhone'},
      {id: 2, name: 'matchTypeOfPhone', label: 'protectedPhone'},
      {id: 3, name: 'matchTypeOfPhone', label: 'unprotectedPhone'},
    ],
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchStatus',
    text: 'status',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {
        id: 1,
        name: 'matchStatus',
        label: 'single',
        genderLabels: {
          male: 'singleStatusMale',
          female: 'singleStatusFemale',
        },
      },
      {
        id: 2,
        name: 'matchStatus',
        label: 'widower',
        genderLabels: {
          male: 'widowedStatusMale',
          female: 'widowedStatusFemale',
        },
      },
      {
        id: 3,
        name: 'matchStatus',
        label: 'divorced',
        genderLabels: {
          male: 'divorcedStatusMale',
          female: 'divorcedStatusFemale',
        },
        hideWhen: [
          {fieldId: 'gender', value: '1'},
          {fieldId: 'isCohen', value: 'true'},
        ],
      },
      {
        id: 4,
        name: 'matchStatus',
        label: 'widowerWithChildren',
        genderLabels: {
          male: 'widowedWithChildrenStatusMale',
          female: 'widowedWithChildrenStatusFemale',
        },
      },
      {
        id: 5,
        name: 'matchStatus',
        label: 'divorcedWithChildren',
        genderLabels: {
          male: 'divorcedWithChildrenStatusMale',
          female: 'divorcedWithChildrenStatusFemale',
        },
        hideWhen: [
          {fieldId: 'gender', value: '1'},
          {fieldId: 'isCohen', value: 'true'},
        ],
      },
    ],
    collapseTitle: 'generalDetails',
  },
  // Placed directly under the status field. Shown for widowed or divorced
  // partners (with or without children).
  {
    id: 'matchCountOfChildren',
    text: 'maxChildren',
    fieldType: 'range',
    minRange: 0,
    maxRange: 10,
    step: 1,
    condition: [
      {fieldId: 'matchStatus', value: '2'},
      {fieldId: 'matchStatus', value: '3'},
      {fieldId: 'matchStatus', value: '4'},
      {fieldId: 'matchStatus', value: '5'},
    ],
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsWantSmoker',
    text: 'openToSmokerQuestion',
    genderTextLabels: {
      male: 'openToSmokerQuestionMale',
      female: 'openToSmokerQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsWantCohen',
    text: 'openToCohenQuestion',
    genderTextLabels: {
      male: 'openToCohenQuestionMale',
      female: 'openToCohenQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsGer',
    text: 'openToConvertQuestion',
    genderTextLabels: {
      male: 'openToConvertQuestionMale',
      female: 'openToConvertQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsHozerBitshuva',
    text: 'openToBaalTeshuvaQuestion',
    genderTextLabels: {
      male: 'openToBaalTeshuvaQuestionMale',
      female: 'openToBaalTeshuvaQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsVaccinatedCorona',
    text: 'openToCovidVaccinatedQuestion',
    genderTextLabels: {
      male: 'openToCovidVaccinatedQuestionMale',
      female: 'openToCovidVaccinatedQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsWantNationalService',
    text: 'openToNationalServiceQuestion',
    genderTextLabels: {
      male: 'openToNationalServiceQuestionMale',
      female: 'openToNationalServiceQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsWantArmy',
    text: 'openToArmyServiceQuestion',
    genderTextLabels: {
      male: 'openToArmyServiceQuestionMale',
      female: 'openToArmyServiceQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsWantOrphan',
    text: 'openToOrphanQuestion',
    genderTextLabels: {
      male: 'openToOrphanQuestionMale',
      female: 'openToOrphanQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsWantDivorcedParents',
    text: 'openToDivorcedParentsQuestion',
    genderTextLabels: {
      male: 'openToDivorcedParentsQuestionMale',
      female: 'openToDivorcedParentsQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
  {
    id: 'matchIsDrivingLicense',
    text: 'openToDrivingLicenseQuestion',
    genderTextLabels: {
      male: 'openToDrivingLicenseQuestionMale',
      female: 'openToDrivingLicenseQuestionFemale',
    },
    fieldType: 'switch',
    collapseTitle: 'generalDetails',
  },
];
