import detailsFormArray from '../../../utils/DetailsFormFields';
import matchFormArray from '../../../utils/MatchFormFields';
import {FormField} from '../../../utils/FormFields.type';
import {WizardFormValues} from '../Wizard.type';
import {applyCandidateRangeDefaults} from './rangeValues';

export const getInitialWizardValues = (fields: FormField[]) =>
  fields.reduce<WizardFormValues>((initialValues, field) => {
    if (field.defaultValue !== undefined) {
      initialValues[field.id] = String(field.defaultValue);
    }

    if (field.fieldType === 'radioButton' && field.options?.length) {
      const defaultOption = field.options[0];
      initialValues[field.id] = defaultOption.label;
      initialValues[`${field.id}OptionId`] = String(defaultOption.id);
    }

    return initialValues;
  }, {});

export const getAllWizardFields = () => [
  ...detailsFormArray,
  ...matchFormArray,
];

// The form state of a brand-new candidate before anything is typed. Defaults
// such as gender 'male' are part of this state, so it is the baseline for
// deciding whether the user has entered anything.
export const getNewCandidateDefaultValues = (): WizardFormValues =>
  applyCandidateRangeDefaults(getInitialWizardValues(getAllWizardFields()));

// The starting state of an edit. A new card preselects a gender; a saved card
// must show only what it stores.
export const getInitialEditValues = (): WizardFormValues => {
  const values = getNewCandidateDefaultValues();
  delete values.gender;
  delete values.genderOptionId;

  return values;
};
