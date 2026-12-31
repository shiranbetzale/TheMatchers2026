import {findFieldOptionByValue} from '../../../utils/formCompletion';
import {educationSelections} from '../../../utils/education';
import {parseArrayValue} from '../../../utils/GenerateField/parseValue';
import {WizardFormValues} from '../Wizard.type';
import {getAllWizardFields} from './fieldDefaults';
import {normalizeGenderForWizard} from './genderStatus';

export const applyWizardOptionIds = (
  values: WizardFormValues,
  fields = getAllWizardFields(),
) => {
  const nextValues = {...values};

  fields.forEach(field => {
    // A multi-select saved by label or translated text is mapped to option ids,
    // which is what the checkboxes compare against. Unknown values are kept.
    if (field.fieldType === 'checkbox' && nextValues[field.id]) {
      const selected = parseArrayValue(nextValues[field.id]);
      const items =
        field.id === 'education' || field.id === 'matchEducation'
          ? educationSelections(field.id, selected)
          : selected;
      const ids = items.map(item => {
        const option = findFieldOptionByValue(field, item);

        return option ? String(option.id) : item;
      });

      if (
        ids.length !== selected.length ||
        ids.some((id, index) => id !== selected[index])
      ) {
        nextValues[field.id] = JSON.stringify(ids);
      }
      return;
    }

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
