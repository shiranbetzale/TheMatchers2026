import React, {useEffect, useMemo} from 'react';
import matchFormArray from '../../utils/MatchFormFields';
import {isChildrenCountApplicable} from '../../utils/MatchFormFields/childrenCount';
import {isCohenPreferenceHidden} from '../../utils/MatchFormFields/applicablePreferences';
import {getSuggestedRange} from '../../components/Wizard/Wizard.helpers/rangeValues';
import CustomCollapse from '../../components/CustomCollapse/CustomCollapse';
import {groupBy} from '../../utils/generalFunction';
import {CollapseSingleType} from '../../components/CustomCollapse/CustomCollapse.type';
import {Option} from '../../utils/FormFields.type';
import {WizardStepComponentProps} from '../../components/Wizard/Wizard.type';
import {
  getVisibleOptions,
  getVisibleFields,
  isRequiredFormField,
  isSectionComplete,
} from '../../utils/formCompletion';

const Step2Screen = (props: WizardStepComponentProps) => {
  const {values, fieldErrors, onChange, onChangeMany, headerAction} = props;
  const genderOptionId = String(values.genderOptionId || '').trim();
  const gender = String(values.gender || '')
    .trim()
    .toLowerCase();
  const partnerGender =
    genderOptionId === '1' || gender === 'male' || gender === 'זכר'
      ? 'female'
      : genderOptionId === '2' || gender === 'female' || gender === 'נקבה'
        ? 'male'
        : undefined;
  const partnerContextValues = partnerGender
    ? {
        ...values,
        genderLabelTarget: partnerGender,
      }
    : values;
  const shouldHideCohenPreference = isCohenPreferenceHidden(values);

  const matchFormArrayBeforeFiltered: CollapseSingleType[] = useMemo(
    () => groupBy(matchFormArray, 'collapseTitle'),
    [],
  );

  const matchFormArrayFiltered = useMemo(
    () =>
      matchFormArrayBeforeFiltered.map(section => ({
        ...section,
        data: getVisibleFields(section.data, values, matchFormArray).filter(
          field =>
            !(shouldHideCohenPreference && field.id === 'matchIsWantCohen'),
        ),
      })),
    [matchFormArrayBeforeFiltered, shouldHideCohenPreference, values],
  );

  useEffect(() => {
    if (shouldHideCohenPreference && values.matchIsWantCohen) {
      onChangeMany({matchIsWantCohen: ''});
    }
  }, [onChangeMany, shouldHideCohenPreference, values.matchIsWantCohen]);

  const hasStaleChildrenCount =
    Boolean(values.matchCountOfChildren) && !isChildrenCountApplicable(values);

  useEffect(() => {
    if (hasStaleChildrenCount) {
      onChangeMany({matchCountOfChildren: ''});
    }
  }, [hasStaleChildrenCount, onChangeMany]);

  const lockedSectionTitles = useMemo(() => {
    const lockedTitles: string[] = [];
    let canOpenNextSection = true;

    matchFormArrayFiltered.forEach(section => {
      if (!canOpenNextSection) {
        lockedTitles.push(section.title);
        return;
      }

      canOpenNextSection = isSectionComplete(
        section.data,
        values,
        matchFormArray,
      );
    });

    return lockedTitles;
  }, [matchFormArrayFiltered, values]);

  const handlePress = (option?: Option) => {
    if (option?.name) {
      onChangeMany({
        [option.name]: option.label,
        [`${option.name}OptionId`]: String(option.id),
        ...(option.name === 'matchZerem' && option.id !== 1
          ? {matchHasidut: ''}
          : {}),
        ...(option.name === 'matchZerem' && option.id !== 3
          ? {matchTribe: ''}
          : {}),
      });
    }
  };

  return (
    <CustomCollapse
      sections={matchFormArrayFiltered.map(section => ({
        ...section,
        data: section.data.map(field => ({
          ...field,
          isRequired: isRequiredFormField(field, values),
          errorText: fieldErrors[field.id],
          options: getVisibleOptions(field, values, matchFormArray),
          value: values[field.id] ?? '',
          contextValues: partnerContextValues,
          ...(field.fieldType === 'range' && !values[field.id]
            ? {
                suggestedRange: getSuggestedRange(field.id, values),
                // Matching needs both the age and the height range.
                unsavedNotice:
                  field.id === 'matchCountOfChildren'
                    ? 'countRangeNotSaved'
                    : 'rangeNotSaved',
              }
            : {}),
          onChangeText: (value: string) => onChange(field.id, value),
        })),
      }))}
      handlePress={(option?: Option | boolean, fieldId?: string) => {
        if (typeof option === 'boolean' && fieldId) {
          onChange(fieldId, String(option));
        }

        if (option && typeof option !== 'boolean') {
          handlePress(option);
        }
      }}
      lockedSectionTitles={lockedSectionTitles}
      autoExpandUnlockedSection
      showRequiredFieldsNote
      headerAction={headerAction}
    />
  );
};

export default Step2Screen;
