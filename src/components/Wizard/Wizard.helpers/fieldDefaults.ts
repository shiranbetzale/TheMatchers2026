import detailsFormArray from '../../../utils/DetailsFormFields';
import matchFormArray from '../../../utils/MatchFormFields';
import {FormField} from '../../../utils/FormFields.type';
import {WizardFormValues} from '../Wizard.type';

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
