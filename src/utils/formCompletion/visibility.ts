import {FormField} from '../FormFields.type';
import {
  isConditionListMatched,
  isFieldVisible,
  isSingleConditionMatched,
} from './conditions';

export const getVisibleOptions = (
  field: FormField,
  values: Record<string, string>,
  fields: FormField[],
) =>
  field.options
    ?.filter(option =>
      isConditionListMatched(
        option.isShow,
        values,
        fields,
        option.isShowMatch,
      ),
    )
    .filter(option => {
      if (!option.hideWhen?.length) {
        return true;
      }

      return !option.hideWhen.every(condition =>
        isSingleConditionMatched(condition, values, fields),
      );
    });

export const getVisibleFields = (
  fields: FormField[],
  values: Record<string, string>,
  allFields = fields,
) => fields.filter(field => isFieldVisible(field, values, allFields));
