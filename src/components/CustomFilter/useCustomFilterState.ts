import {useMemo, useState} from 'react';

import FilterFields from '../../utils/FilterFields';
import {Option} from '../../utils/FormFields.type';
import {CardsFilterValues, CustomFilterType} from './CustomFilter.type';

type UseCustomFilterStateArgs = {
  values: CardsFilterValues;
  isMyCards: boolean;
  matcherName?: string;
  nameOptions: {id: number; name: string; label: string}[];
  matcherOptions: {id: number; name: string; label: string}[];
  onApply: NonNullable<CustomFilterType['onApply']>;
  onReset: NonNullable<CustomFilterType['onReset']>;
};

export const useCustomFilterState = ({
  values,
  isMyCards,
  matcherName,
  nameOptions,
  matcherOptions,
  onApply,
  onReset,
}: UseCustomFilterStateArgs) => {
  const [name, setName] = useState(values.name || '');
  const [city, setCity] = useState(values.city || '');
  const [gender, setGender] = useState<'' | 'male' | 'female'>(
    values.gender || '',
  );
  const [selectedMatcherName, setSelectedMatcherName] = useState(
    values.matcherName || matcherName || '',
  );
  const [isMyCardsValue, setIsMyCardsValue] = useState(
    Boolean(values.isMyCards ?? isMyCards),
  );

  const filterFields = useMemo(
    () => [
      {
        id: 'name',
        text: 'nameLabel',
        fieldType: 'autocomplete' as const,
        value: name,
        options: nameOptions,
        onChangeText: setName,
        handlePress: (option?: Option | boolean) => {
          if (option && typeof option !== 'boolean') {
            setName(option.label || '');
          }
        },
        isSmallSize: true,
      },
      {
        id: 'city',
        text: 'cityLabel',
        fieldType: 'autocomplete' as const,
        options: [],
        autocompleteSource: 'israelCities' as const,
        value: city,
        onChangeText: setCity,
        isSmallSize: true,
      },
      {
        id: 'matcherName',
        text: 'cardMatchmaker',
        fieldType: 'select' as const,
        value: selectedMatcherName,
        isEditable: !matcherName,
        options: matcherOptions,
        allowClear: true,
        handlePress: (option?: Option | boolean) =>
          setSelectedMatcherName(
            option && typeof option !== 'boolean'
              ? option.originalLabel || option.label || ''
              : '',
          ),
        isSmallSize: true,
      },
      {
        id: 'isMyCards',
        text: 'myCards',
        fieldType: 'switch' as const,
        value: String(isMyCardsValue),
        handlePress: (value?: Option | boolean) =>
          setIsMyCardsValue(Boolean(value)),
        isSmallSize: true,
      },
      {
        id: 'gender',
        text: 'genderLabel',
        fieldType: 'radioButton' as const,
        options: [
          {id: 1, name: 'gender', label: 'male'},
          {id: 2, name: 'gender', label: 'female'},
        ],
        value: gender || undefined,
        handlePress: (option?: Option | boolean) => {
          if (!option || typeof option === 'boolean') {
            setGender('');
            return;
          }

          setGender(option.label === 'female' ? 'female' : 'male');
        },
        isSmallSize: true,
      },
      ...FilterFields.filter(
        field =>
          !['name', 'city', 'matcherName', 'isMyCards', 'gender'].includes(
            field.id,
          ),
      ),
    ],
    [
      city,
      gender,
      isMyCardsValue,
      matcherName,
      matcherOptions,
      name,
      nameOptions,
      selectedMatcherName,
    ],
  );

  const handleApply = () => {
    onApply({
      name: name.trim() || undefined,
      city: city.trim() || undefined,
      gender,
      matcherName: selectedMatcherName || undefined,
      isMyCards: isMyCardsValue,
    });
  };

  const handleReset = () => {
    setName('');
    setCity('');
    setGender('');
    setSelectedMatcherName(matcherName || '');
    setIsMyCardsValue(Boolean(isMyCards));
    onReset();
  };

  return {filterFields, handleApply, handleReset};
};
