import {useEffect, useRef, useState} from 'react';

import {
  WizardFormValues,
} from '../../components/Wizard/Wizard.type';
import {getNewCandidateDefaultValues} from '../../components/Wizard/Wizard.helpers';
import {getSuggestedRange} from '../../components/Wizard/Wizard.helpers/rangeValues';
import {getSessionUser} from '../../services/session';
import {
  loadCandidateWizardDraft,
  saveCandidateWizardDraft,
} from '../../services/wizardDraft';
import {hasCandidateInput} from './Step1Screen.helpers';

// Marks a draft whose ranges were all chosen by the person.
const CHOSEN_RANGES_KEY = 'draftRangesChosen';

// Earlier versions wrote suggested age and height ranges into the form, and so
// into the draft. In an unmarked draft a range equal to the suggestion is
// dropped, so it is not saved without being chosen.
const readDraftValues = (draft: WizardFormValues): WizardFormValues => {
  const {[CHOSEN_RANGES_KEY]: isMarked, ...values} = draft;

  if (isMarked) {
    return values;
  }

  ['matchRangeAges', 'matchRangeHeights'].forEach(id => {
    const suggested = getSuggestedRange(id, values);

    if (suggested && values[id] === JSON.stringify(suggested)) {
      delete values[id];
    }
  });

  return values;
};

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

        const restored = draft ? readDraftValues(draft) : null;
        const sessionPhone = String(sessionUser?.phone || '').trim();
        const currentValues = valuesRef.current;

        // Fields typed while the draft was loading are kept, so the draft is
        // not applied over them.
        const canRestoreDraft =
          Boolean(restored) &&
          Object.keys(restored ?? {}).length > 0 &&
          !hasCandidateInput(currentValues, getNewCandidateDefaultValues());

        if (canRestoreDraft && restored) {
          // A phone the candidate typed or was given always wins over the draft.
          onChangeManyRef.current({
            ...restored,
            phone: currentValues.phone || restored.phone || sessionPhone,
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

    saveCandidateWizardDraft({...values, [CHOSEN_RANGES_KEY]: '1'}).catch(error => {
      console.warn('Failed to save candidate wizard draft', error);
    });
  }, [isEnabled, isHydrated, values]);
};
