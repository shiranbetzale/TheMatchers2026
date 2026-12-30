import {useEffect, useRef, useState} from 'react';

import {
  WizardFormValues,
} from '../../components/Wizard/Wizard.type';
import {getNewCandidateDefaultValues} from '../../components/Wizard/Wizard.helpers';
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
  // Only a new candidate card uses the draft. Editing a saved card must never
  // overwrite the account draft or fill a card from it.
  isEnabled: boolean;
};

// Restores the account's unfinished candidate draft, then prefills the account
// phone when the candidate has no phone yet. Saving starts only after this
// restore has finished, so the empty starting form never overwrites a draft.
export const useStep1DraftSync = ({
  values,
  onChange,
  onChangeMany,
  isEnabled,
}: UseStep1DraftSyncArgs) => {
  const [isHydrated, setIsHydrated] = useState(false);

  // The restore runs once and must read the latest values and callbacks, so
  // they are kept in refs rather than in the effect's dependencies. Otherwise
  // every keystroke would cancel a restore that is still in progress.
  const valuesRef = useRef(values);
  const onChangeRef = useRef(onChange);
  const onChangeManyRef = useRef(onChangeMany);
  valuesRef.current = values;
  onChangeRef.current = onChange;
  onChangeManyRef.current = onChangeMany;

  useEffect(() => {
    if (!isEnabled) {
      return;
    }

    let isMounted = true;

    const hydrateCandidateForm = async () => {
      // A form the candidate already filled in is never replaced by a draft,
      // so the draft is not even read for it.
      const hasTypedInput = hasCandidateInput(
        valuesRef.current,
        getNewCandidateDefaultValues(),
      );

      try {
        const [sessionUser, draft] = await Promise.all([
          getSessionUser(),
          hasTypedInput ? null : loadCandidateWizardDraft(),
        ]);

        if (!isMounted) {
          return;
        }

        const sessionPhone = String(sessionUser?.phone || '').trim();
        const currentValues = valuesRef.current;

        // Fields typed while the draft was loading are kept, so the draft is
        // not applied over them.
        const canRestoreDraft =
          Boolean(draft) &&
          Object.keys(draft ?? {}).length > 0 &&
          !hasCandidateInput(currentValues, getNewCandidateDefaultValues());

        if (canRestoreDraft && draft) {
          // A phone the candidate typed or was given always wins over the draft.
          onChangeManyRef.current({
            ...draft,
            phone: currentValues.phone || draft.phone || sessionPhone,
          });
          return;
        }

        if (!currentValues.phone && sessionPhone) {
          onChangeRef.current('phone', sessionPhone);
        }
      } catch (error) {
        console.warn('Failed to restore candidate wizard draft', error);
      } finally {
        if (isMounted) {
          setIsHydrated(true);
        }
      }
    };

    hydrateCandidateForm();

    return () => {
      isMounted = false;
    };
  }, [isEnabled]);

  useEffect(() => {
    if (!isEnabled || !isHydrated) {
      return;
    }

    saveCandidateWizardDraft(values).catch(error => {
      console.warn('Failed to save candidate wizard draft', error);
    });
  }, [isEnabled, isHydrated, values]);
};
