import {FormField} from '../FormFields.type';
import {rangeFields} from './ranges';
import {generalPreferenceFields} from './generalPreferences';
import {styleAndBackgroundFields} from './styleAndBackground';
import {workAndEducationFields} from './workAndEducation';
import {appearanceFields} from './appearance';
import {additionalDetailsFields} from './additionalDetails';

const matchFormArray: FormField[] = [
  ...rangeFields,
  ...generalPreferenceFields,
  ...styleAndBackgroundFields,
  ...workAndEducationFields,
  ...appearanceFields,
  ...additionalDetailsFields,
];

export default matchFormArray;
