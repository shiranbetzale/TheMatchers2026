import {useEffect, useRef} from 'react';

import {WizardFormValues} from '../../components/Wizard/Wizard.type';
import {getSessionUser} from '../../services/session';
import {
  loadCandidateWizardDraft,
  saveCandidateWizardDraft,
} from '../../services/wizardDraft';
import {hasCandidateInput} from './Step1Screen.helpers';

type UseStep1DraftSyncArgs = {
  values: WizardFormValues;
  onChange: (id: string, value: string) => void;
  onChangeMany: (values: WizardFormValues) => void;
};

export const useStep1DraftSync = ({
  values,
  onChange,
  onChangeMany,
}: UseStep1DraftSyncArgs) => {
  const hasRestoredDraftRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const restoreCandidateDraft = async () => {
      if (hasRestoredDraftRef.current || hasCandidateInput(values)) {
        return;
      }

      hasRestoredDraftRef.current = true;

      try {
        const sessionUser = await getSessionUser();
        const sessionPhone = String(sessionUser?.phone || '').trim();
        const draft = await loadCandidateWizardDraft(sessionPhone || values.phone);

        if (!isMounted) {
          return;
        }

        if (draft && Object.keys(draft).length > 0) {
          onChangeMany({
            ...draft,
            ...(draft.phone || sessionPhone ? {phone: draft.phone || sessionPhone} : {}),
          });
          return;
        }

        if (!values.phone && sessionPhone) {
          onChange('phone', sessionPhone);
        }
      } catch (error) {
        console.warn('Failed to restore candidate wizard draft', error);
      }
    };

    restoreCandidateDraft();

    return () => {
      isMounted = false;
    };
  }, [onChange, onChangeMany, values]);

  useEffect(() => {
    saveCandidateWizardDraft(values, values.phone).catch(error => {
      console.warn('Failed to save candidate wizard draft', error);
    });
  }, [values]);
};
