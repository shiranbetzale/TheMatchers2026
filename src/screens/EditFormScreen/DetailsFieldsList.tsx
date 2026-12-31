import React from 'react';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import detailsFormArray from '../../utils/DetailsFormFields';
import generateField from '../../utils/GenerateField';
import {Option} from '../../utils/FormFields.type';
import {
  getVisibleFields,
  getVisibleOptions,
  isRequiredFormField,
} from '../../utils/formCompletion';
import {styles} from './EditFormScreen.style';
import {denormalizeGender} from './EditFormScreen.helpers';

type DetailsFieldsListProps = {
  isSaving: boolean;
  formValues: Record<string, string>;
  setFormValues: React.Dispatch<
    React.SetStateAction<Record<string, string>>
  >;
  updateField: (id: string, value: string) => void;
  updateBirthDate: (date: Date) => void;
};

const DetailsFieldsList = ({
  isSaving,
  formValues,
  setFormValues,
  updateField,
  updateBirthDate,
}: DetailsFieldsListProps) => {
  const visibleDetailsFields = React.useMemo(
    () => getVisibleFields(detailsFormArray, formValues, detailsFormArray),
    [formValues],
  );

  return (
    <>
      {visibleDetailsFields.map((item, index) => {
        const itemIsEditable =
          item.isEditable === false ? false : !isSaving;
        const visibleOptions = getVisibleOptions(
          item,
          formValues,
          detailsFormArray,
        );

        const fieldProps =
          item.fieldType === 'input' || item.fieldType === 'autocomplete'
            ? {
                ...item,
                isRequired: isRequiredFormField(item, formValues),
                options: visibleOptions,
                value: formValues[item.id] ?? '',
                isEditable: itemIsEditable,
                onChangeText: (value: string) => updateField(item.id, value),
              }
            : item.fieldType === 'datePicker'
              ? {
                  ...item,
                  isRequired: isRequiredFormField(item, formValues),
                  options: visibleOptions,
                  value: formValues[item.id] ?? '',
                  isEditable: itemIsEditable,
                  onChangeDate:
                    item.id === 'birthDate'
                      ? updateBirthDate
                      : (date: Date) =>
                          updateField(item.id, date.toISOString()),
                }
              : {
                  ...item,
                  isRequired: isRequiredFormField(item, formValues),
                  options: visibleOptions,
                  value: formValues[item.id] ?? '',
                  isEditable: itemIsEditable,
                  handlePress: (option?: Option | boolean) => {
                    if (!itemIsEditable) {
                      return;
                    }

                    if (typeof option === 'boolean') {
                      updateField(item.id, String(option));
                      return;
                    }

                    if (option && typeof option !== 'boolean') {
                      setFormValues(prev => ({
                        ...prev,
                        [item.id]:
                          item.id === 'gender'
                            ? denormalizeGender(String(option.id))
                            : String(option.id),
                        [`${item.id}OptionId`]: String(option.id),
                      }));
                    }
                  },
                };

        return (
          <WhiteCard
            key={item.id || index}
            customStyle={styles.whiteCardContainer}>
            {generateField(fieldProps)}
          </WhiteCard>
        );
      })}
    </>
  );
};

export default DetailsFieldsList;
