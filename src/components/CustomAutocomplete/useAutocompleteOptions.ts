import {useEffect, useMemo, useRef, useState} from 'react';
import {Keyboard, TextInput} from 'react-native';

import {Option} from '../../utils/FormFields.type';
import {fetchIsraelCities} from '../../services/cities';

type UseAutocompleteOptionsArgs = {
  value?: string | number;
  options: Option[];
  autocompleteSource?: string;
  isEditable: boolean;
  onChangeText: (value: string) => void;
  onSelect: (option: Option) => void;
};

export const useAutocompleteOptions = ({
  value,
  options,
  autocompleteSource,
  isEditable,
  onChangeText,
  onSelect,
}: UseAutocompleteOptionsArgs) => {
  const [isOpen, setIsOpen] = useState(false);
  const [remoteOptions, setRemoteOptions] = useState<Option[]>(options);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const requestIdRef = useRef(0);
  const inputRef = useRef<TextInput>(null);

  const valueText = value?.toString() ?? selectedText;

  useEffect(() => {
    setRemoteOptions(options);
  }, [options]);

  useEffect(() => {
    if (autocompleteSource !== 'israelCities' || !isEditable) {
      return;
    }

    const query = valueText.trim();

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setIsLoading(true);

    const timeoutId = setTimeout(() => {
      fetchIsraelCities(query)
        .then(cities => {
          if (requestIdRef.current === requestId) {
            setRemoteOptions(cities);
          }
        })
        .catch(() => {
          if (requestIdRef.current === requestId) {
            setRemoteOptions(options);
          }
        })
        .finally(() => {
          if (requestIdRef.current === requestId) {
            setIsLoading(false);
          }
        });
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [autocompleteSource, isEditable, options, valueText]);

  const filteredOptions = useMemo(() => {
    const query = valueText.trim().toLowerCase();
    const activeOptions =
      autocompleteSource === 'israelCities' ? remoteOptions : options;

    if (!query) {
      return activeOptions;
    }

    return activeOptions.filter(option =>
      String(option.label || '')
        .toLowerCase()
        .includes(query),
    );
  }, [autocompleteSource, options, remoteOptions, valueText]);

  // Hiding the keyboard (Android back button) leaves the input focused.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      inputRef.current?.blur();
      setIsOpen(false);
    });

    return () => subscription.remove();
  }, [isOpen]);

  const handleSelect = (option: Option) => {
    const selectedLabel = String(option.label || '');

    setSelectedText(selectedLabel);
    onChangeText(selectedLabel);
    onSelect(option);
    setIsOpen(false);
    inputRef.current?.blur();
    Keyboard.dismiss();
  };

  const handleClear = () => {
    setSelectedText('');
    onChangeText('');
    setIsOpen(false);
    inputRef.current?.blur();
    Keyboard.dismiss();
  };

  const handleBlur = () => {
    // Delayed so a tap on a suggestion item (which blurs the input first)
    // still has time to register before the list unmounts.
    setTimeout(() => setIsOpen(false), 150);
  };

  return {
    isOpen,
    setIsOpen,
    isLoading,
    filteredOptions,
    valueText,
    setSelectedText,
    handleSelect,
    handleClear,
    handleBlur,
    inputRef,
  };
};
