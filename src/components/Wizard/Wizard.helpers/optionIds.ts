import {findFieldOptionByValue} from '../../../utils/formCompletion';
import {WizardFormValues} from '../Wizard.type';
import {getAllWizardFields} from './fieldDefaults';
import {normalizeGenderForWizard} from './genderStatus';

export const applyWizardOptionIds = (
  values: WizardFormValues,
  fields = getAllWizardFields(),
) => {
  const nextValues = {...values};

  fields.forEach(field => {
    if (
      (field.fieldType !== 'radioButton' && field.fieldType !== 'select') ||
      !field.options?.length
    ) {
      return;
    }

    const value = nextValues[field.id];

    if (!value) {
      return;
    }

    if (field.id === 'gender') {
      const normalizedGender = normalizeGenderForWizard(value);
      const genderOptionId =
        normalizedGender === 'male'
          ? '1'
          : normalizedGender === 'female'
            ? '2'
            : '';

      if (genderOptionId) {
        nextValues.gender = normalizedGender;
        nextValues.genderOptionId = genderOptionId;
        return;
      }
    }

    const selectedOption = findFieldOptionByValue(field, value);

    if (selectedOption) {
      nextValues[field.id] = selectedOption.label;
      nextValues[`${field.id}OptionId`] = String(selectedOption.id);
    }
  });

  return nextValues;
};
