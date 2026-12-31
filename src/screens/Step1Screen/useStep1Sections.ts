import {useMemo} from 'react';

import {CollapseSingleType} from '../../components/CustomCollapse/CustomCollapse.type';
import {WizardFormValues} from '../../components/Wizard/Wizard.type';
import detailsFormArray from '../../utils/DetailsFormFields';
import {Option} from '../../utils/FormFields.type';
import {getVisibleFields, isSectionComplete} from '../../utils/formCompletion';
import {groupBy} from '../../utils/generalFunction';
import {getGenderDependentResetValues} from './Step1Screen.helpers';

type UseStep1SectionsArgs = {
  values: WizardFormValues;
  onChangeMany: (values: WizardFormValues) => void;
};

export const useStep1Sections = ({values, onChangeMany}: UseStep1SectionsArgs) => {
  const detailsFormArrayBeforeFiltered: CollapseSingleType[] = useMemo(
    () => groupBy(detailsFormArray, 'collapseTitle'),
    [],
  );

  const detailsFormArrayFiltered = useMemo(
    () =>
      detailsFormArrayBeforeFiltered.map(section => ({
        ...section,
        data: getVisibleFields(section.data, values, detailsFormArray),
      })),
    [detailsFormArrayBeforeFiltered, values],
  );

  const lockedSectionTitles = useMemo(() => {
    const lockedTitles: string[] = [];
    let canOpenNextSection = true;

    detailsFormArrayFiltered.forEach(section => {
      if (!canOpenNextSection) {
        lockedTitles.push(section.title);
        return;
      }

      canOpenNextSection = isSectionComplete(
        section.data,
        values,
        detailsFormArray,
      );
    });

    return lockedTitles;
  }, [detailsFormArrayFiltered, values]);

  const handlePress = (option?: Option) => {
    if (option?.name) {
      onChangeMany({
        // Tapping the already selected gender must not clear the answers
        // that depend on it.
        ...(option.name === 'gender' &&
        String(option.id) !== String(values.genderOptionId || '')
          ? getGenderDependentResetValues()
          : {}),
        [option.name]: option.label,
        [`${option.name}OptionId`]: String(option.id),
        ...(option.name === 'zerem' && option.id !== 1 ? {hasidut: ''} : {}),
        ...(option.name === 'zerem' && option.id !== 3 ? {tribe: ''} : {}),
      });
    }
  };

  return {detailsFormArrayFiltered, lockedSectionTitles, handlePress};
};
