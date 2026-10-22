import {FormField} from '../FormFields.type';

export const contactDetailsFields: FormField[] = [
  {
    id: 'phone',
    text: 'phoneLabel',
    keyboardTypeOption: 'phone-pad',
    inputMode: 'tel',
    onlyDigits: true,
    fieldType: 'input',
    collapseTitle: 'contactDetails',
    maxLength: 10,
  },
  {
    id: 'typeOfPhone',
    text: 'phoneTypeLabel',
    fieldType: 'select',
    handlePress: () => console.log(),
    options: [
      {id: 1, name: 'typeOfPhone', label: 'kosherPhone'},
      {id: 2, name: 'typeOfPhone', label: 'protectedPhone'},
      {id: 3, name: 'typeOfPhone', label: 'unprotectedPhone'},
    ],
    collapseTitle: 'contactDetails',
  },
  {
    id: 'mail',
    text: 'emailLabel',
    keyboardTypeOption: 'email-address',
    inputMode: 'email',
    fieldType: 'input',
    collapseTitle: 'contactDetails',
  },
];
