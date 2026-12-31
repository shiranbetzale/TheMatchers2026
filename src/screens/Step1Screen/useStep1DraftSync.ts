import {useEffect, useRef, useState} from 'react';

import {WizardFormValues} from '../../components/Wizard/Wizard.type';
import {getNewCandidateDefaultValues} from '../../components/Wizard/Wizard.helpers';
import {getSuggestedRange} from '../../components/Wizard/Wizard.helpers/rangeValues';
import {getSessionUser} from '../../services/session';
import {educationSelections} from '../../utils/education';
import {
  loadCandidateWizardDraft,
  saveCandidateWizardDraft,
} from '../../services/wizardDraft';
import {hasCandidateInput} from './Step1Screen.helpers';

// Draft metadata is removed before restoring form fields.
const MANUAL_PHONE_KEY = 'draftManualPhone';
const CHOSEN_RANGES_KEY = 'draftRangesChosen';

// Earlier versions wrote suggested age and height ranges into the form, and so
// into the draft. In an unmarked draft a range equal to the suggestion is
// dropped, so it is not saved without being chosen.
const readDraftValues = (draft: WizardFormValues): WizardFormValues => {
  const {[CHOSEN_RANGES_KEY]: isMarked, ...values} = draft;
  delete values[MANUAL_PHONE_KEY];
  delete values.matcherPhone;
  for (const field of ['education', 'matchEducation'] as const) {
    if (values[field]) {
      values[field] = JSON.stringify(educationSelections(field, values[field]));
    }
  }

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
  onChangeMany: (values: WizardFormValues) => void;
  // Only a new candidate card uses the draft. Editing a saved card must never
  // overwrite the account draft or fill a card from it.
  isEnabled: boolean;
  // Changes when the form is started over; the draft is then restored again.
  resetKey?: number;
};

// Restore before saving so the empty starting form never overwrites a draft.
export const useStep1DraftSync = ({
  values,
  onChangeMany,
  isEnabled,
  resetKey,
}: UseStep1DraftSyncArgs) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const hydratedKey = useRef(resetKey);

  // The restore runs once and must read the latest values and callbacks, so
  // they are kept in refs rather than in the effect's dependencies. Otherwise
  // every keystroke would cancel a restore that is still in progress.
  const valuesRef = useRef(values);
  const onChangeManyRef = useRef(onChangeMany);
  valuesRef.current = values;
  onChangeManyRef.current = onChangeMany;

  useEffect(() => {
    if (!isEnabled) {
      return;
    }

    let isMounted = true;
    // On a reset the form still holds the previous values when this runs.
    const isReset = hydratedKey.current !== resetKey;
    hydratedKey.current = resetKey;
    setIsHydrated(false);

    const hydrateCandidateForm = async () => {
      // A form the candidate already filled in is never replaced by a draft,
      // so the draft is not even read for it.
      const hasTypedInput = hasCandidateInput(
        valuesRef.current,
        getNewCandidateDefaultValues(),
      );

      try {
        const draft =
          hasTypedInput && !isReset ? null : await loadCandidateWizardDraft();
        if (!draft || !isMounted) {
          return;
        }

        const restored = readDraftValues(draft);
        // Older drafts automatically copied the signed-in account number.
        if (restored.phone && !draft[MANUAL_PHONE_KEY]) {
          const account = await getSessionUser();
          if (restored.phone === String(account?.phone || '').trim()) {
            delete restored.phone;
          }
        }

        if (!isMounted) {
          return;
        }

        const current = valuesRef.current;
        if (
          Object.keys(restored).length &&
          !hasCandidateInput(current, getNewCandidateDefaultValues())
        ) {
          onChangeManyRef.current({
            ...restored,
            phone: current.phone || restored.phone || '',
          });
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
  }, [isEnabled, resetKey]);

  useEffect(() => {
    if (!isEnabled || !isHydrated) {
      return;
    }

    saveCandidateWizardDraft({
      ...values,
      [CHOSEN_RANGES_KEY]: '1',
      [MANUAL_PHONE_KEY]: '1',
    }).catch(error => {
      console.warn('Failed to save candidate wizard draft', error);
    });
  }, [isEnabled, isHydrated, values]);
};
