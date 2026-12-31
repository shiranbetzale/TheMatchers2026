import {getGenderDependentResetValues} from '../../../screens/Step1Screen/Step1Screen.helpers';
import {WizardFormValues} from '../Wizard.type';

// Answers the form resets when the field they depend on changes.
export const DEPENDENTS: Record<string, string[]> = {
  gender: Object.keys(getGenderDependentResetValues()),
  zerem: ['hasidut', 'tribe'],
  matchZerem: ['matchHasidut', 'matchTribe'],
  status: ['matchIsWantCohen'],
};

const selection = (values: WizardFormValues, id: string) =>
  String(values[`${id}OptionId`] || values[id] || '');

// A selection resets the answers that depend on it only when it replaces an
// existing one. On a saved card "existing" means saved: choosing a value the card
// never had keeps everything, and choosing the saved value again brings the
// saved answers back.
export const resolveDependentValues = (
  incoming: WizardFormValues,
  current: WizardFormValues,
  saved?: WizardFormValues,
): WizardFormValues => {
  const resolved = {...incoming};

  Object.entries(DEPENDENTS).forEach(([source, dependents]) => {
    if (!(`${source}OptionId` in incoming)) {
      return;
    }

    const previous = selection(current, source);
    const next = selection(incoming, source);
    const original = saved ? selection(saved, source) : '';
    const dropResets = () =>
      dependents.forEach(key => {
        if (resolved[key] === '') {
          delete resolved[key];
        }
      });

    if (!previous || previous === next || (saved && !original)) {
      dropResets();
      return;
    }

    if (saved && next === original) {
      dependents.forEach(key => {
        resolved[key] = saved[key] ?? '';
      });
    }
  });

  return resolved;
};
