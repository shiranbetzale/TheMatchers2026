import {WizardFormValues} from '../Wizard.type';

export const clearRelationshipValues = (
  values: WizardFormValues,
): WizardFormValues => ({
  ...values,
  status: '',
  statusOptionId: '',
  isEngaged: 'false',
  isMarried: 'false',
  partnerName: '',
  partnerProfileId: '',
  partnerOutsideApp: 'false',
  collaborationMatchmaker: '',
});

export const getRelationshipValues = (
  values: WizardFormValues,
): WizardFormValues => ({
  isEngaged: values.isEngaged || 'false',
  isMarried: values.isMarried || 'false',
  partnerName: values.partnerName || '',
  partnerProfileId: values.partnerProfileId || '',
  partnerOutsideApp: values.partnerOutsideApp || 'false',
  collaborationMatchmaker: values.collaborationMatchmaker || '',
});
