import React from 'react';
import CustomCollapse from '../../components/CustomCollapse/CustomCollapse';
import {WizardStepComponentProps} from '../../components/Wizard/Wizard.type';
import detailsFormArray from '../../utils/DetailsFormFields';
import {Option} from '../../utils/FormFields.type';
import {getVisibleOptions, isRequiredFormField} from '../../utils/formCompletion';
import {calculateAge, formatHebrewDate} from '../../utils/generalFunction';
import {useStep1DraftSync} from './useStep1DraftSync';
import {useStep1Sections} from './useStep1Sections';

const Step1Screen = (props: WizardStepComponentProps) => {
  const {values, fieldErrors, onChange, onChangeMany, headerAction} = props;

  useStep1DraftSync({values, onChange, onChangeMany});

  const {detailsFormArrayFiltered, lockedSectionTitles, handlePress} =
    useStep1Sections({values, onChangeMany});

  return (
    <CustomCollapse
      sections={detailsFormArrayFiltered.map(section => ({
        ...section,
        data: section.data.map(field => ({
          ...field,
          isRequired: isRequiredFormField(field),
          errorText: fieldErrors[field.id],
          options: getVisibleOptions(field, values, detailsFormArray),
          value: values[field.id] ?? '',
          contextValues: values,
          onChangeText: (value: string) => onChange(field.id, value),
          onChangeDate: (date: Date) => {
            if (field.id === 'birthDate') {
              onChangeMany({
                birthDate: date.toISOString(),
                birthDateHe: formatHebrewDate(date),
                age: String(calculateAge(date)),
              });
              return;
            }

            onChange(field.id, date.toISOString());
          },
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

export default Step1Screen;
