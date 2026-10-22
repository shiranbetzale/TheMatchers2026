import {validateWizardField} from '../../../utils/formCompletion';
import {WizardFormValues} from '../Wizard.type';

export const validateWizardValues = (values: WizardFormValues) =>
  Object.fromEntries(
    Object.entries(values).map(([id, value]) => [
      id,
      validateWizardField(id, value, values),
    ]),
  );
