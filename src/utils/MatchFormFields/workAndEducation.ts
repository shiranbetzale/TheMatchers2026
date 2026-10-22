import {FormField} from '../FormFields.type';

export const workAndEducationFields: FormField[] = [
  {
    id: 'matchWhatWorks',
    text: 'occupation',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {
        id: 1,
        name: 'matchWhatWorks',
        label: 'yeshivaStudent',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
      {
        id: 2,
        name: 'matchWhatWorks',
        label: 'kollelStudent',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
      {id: 3, name: 'matchWhatWorks', label: 'working'},
      {id: 4, name: 'matchWhatWorks', label: 'academicStudent'},
      {id: 5, name: 'matchWhatWorks', label: 'workingAndStudyingAcademic'},
      {
        id: 6,
        name: 'matchWhatWorks',
        label: 'workingAndLearning',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
      {
        id: 7,
        name: 'matchWhatWorks',
        label: 'midrashaStudent',
        isShow: [{fieldId: 'gender', value: '1'}],
      },
    ],
    collapseTitle: 'workAndEducation',
  },
  {
    id: 'matchEducation',
    text: 'education',
    fieldType: 'checkbox',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'matchEducation', label: 'degree'},
      {id: 2, name: 'matchEducation', label: 'practicalEngineer'},
      {id: 3, name: 'matchEducation', label: 'matriculation'},
      {
        id: 4,
        name: 'matchEducation',
        label: 'yeshivaEducation',
        isShow: [{fieldId: 'gender', value: '2'}],
      },
      {
        id: 5,
        name: 'matchEducation',
        label: 'chitzimEducation',
        isShow: [{fieldId: 'gender', value: '1'}],
      },
    ],
    collapseTitle: 'workAndEducation',
  },
];
