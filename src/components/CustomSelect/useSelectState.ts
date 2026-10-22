import {useEffect, useState} from 'react';
import {GestureResponderEvent} from 'react-native';

import {Option} from '../../utils/FormFields.type';

type UseSelectStateArgs = {
  value?: string | number;
  options: Option[];
  onSelect: (option?: Option) => void;
};

export const useSelectState = ({value, options, onSelect}: UseSelectStateArgs) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<Option | undefined>();
  const selectedValue = String(value || '');

  const findOptionByValue = (searchValue: string) =>
    options.find(option => {
      const genderLabelValues = option.genderLabels
        ? Object.values(option.genderLabels)
        : [];

      return (
        String(option.id) === searchValue ||
        option.label === searchValue ||
        option.originalLabel === searchValue ||
        option.name === searchValue ||
        genderLabelValues.includes(searchValue)
      );
    });

  const displayOption =
    selectedValue && selectedOption
      ? selectedOption
      : findOptionByValue(selectedValue);

  useEffect(() => {
    setSelectedOption(
      selectedValue ? findOptionByValue(selectedValue) : undefined,
    );
  }, [selectedValue, options]);

  const handleSelect = (option: Option) => {
    setSelectedOption(option);
    onSelect(option);
    setIsOpen(false);
  };

  const handleClear = (event: GestureResponderEvent) => {
    event.stopPropagation();
    setSelectedOption(undefined);
    onSelect(undefined);
    setIsOpen(false);
  };

  return {isOpen, setIsOpen, selectedValue, displayOption, handleSelect, handleClear};
};
