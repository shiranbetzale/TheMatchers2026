import {FormField} from '../FormFields.type';
import {personalDetailsFields} from './personalDetails';
import {contactDetailsFields} from './contactDetails';
import {styleSectionFields} from './styleSection';
import {generalDetailsFields} from './generalDetails';
import {workAndEducationFields} from './workAndEducation';
import {appearanceFields} from './appearance';
import {additionalDetailsFields} from './additionalDetails';

const detailsFormArray: FormField[] = [
  ...personalDetailsFields,
  ...contactDetailsFields,
  ...styleSectionFields,
  ...generalDetailsFields,
  ...workAndEducationFields,
  ...appearanceFields,
  ...additionalDetailsFields,
];

export default detailsFormArray;
