import {useEffect, useState} from 'react';

type UseRangeStateArgs = {
  value?: number[];
  minRange: number;
  maxRange: number;
  step: number;
  onChange?: (values: number[]) => void;
};

export const useRangeState = ({
  value,
  minRange,
  maxRange,
  step,
  onChange,
}: UseRangeStateArgs) => {
  const [rangeValues, setRangeValues] = useState<number[]>(
    value?.length === 2 ? value : [minRange, maxRange],
  );
  const [inputValues, setInputValues] = useState<string[]>(
    (value?.length === 2 ? value : [minRange, maxRange]).map(item =>
      String(item),
    ),
  );

  useEffect(() => {
    const next = value?.length === 2 ? value : [minRange, maxRange];

    setRangeValues(next);
    setInputValues(next.map(item => String(item)));
  }, [value?.[0], value?.[1]]);

  const handleRangeChange = (values: number[]) => {
    setRangeValues(values);
    setInputValues(values.map(item => String(item)));
    onChange?.(values);
  };

  const clampValue = (nextValue: number, index: 0 | 1) => {
    const steppedValue =
      minRange + Math.round((nextValue - minRange) / step) * step;
    const clampedValue = Math.min(maxRange, Math.max(minRange, steppedValue));

    if (index === 0) {
      return Math.min(clampedValue, rangeValues[1]);
    }

    return Math.max(clampedValue, rangeValues[0]);
  };

  const updateRangeValue = (index: 0 | 1, direction: -1 | 1) => {
    const nextValues = [...rangeValues];
    nextValues[index] = clampValue(nextValues[index] + direction * step, index);
    handleRangeChange(nextValues);
  };

  const updateInputValue = (index: 0 | 1, textValue: string) => {
    const digitsOnly = textValue.replace(/[^\d]/g, '');
    const nextInputValues = [...inputValues];
    nextInputValues[index] = digitsOnly;
    setInputValues(nextInputValues);

    const typedNumber = Number(digitsOnly);

    // A partly typed number is often out of bounds ("2" on the way to "25"), so
    // only a value that fits as it stands is applied while typing.
    if (!digitsOnly || clampValue(typedNumber, index) !== typedNumber) {
      return;
    }

    const nextValues = [...rangeValues];
    nextValues[index] = typedNumber;
    handleRangeChange(nextValues);
  };

  const commitInputValue = (index: 0 | 1) => {
    const typedValue = inputValues[index];
    const nextValues = [...rangeValues];

    if (typedValue) {
      nextValues[index] = clampValue(Number(typedValue), index);
    }

    if (nextValues[index] !== rangeValues[index]) {
      handleRangeChange(nextValues);
      return;
    }

    setInputValues(rangeValues.map(item => String(item)));
  };

  return {
    rangeValues,
    inputValues,
    handleRangeChange,
    updateRangeValue,
    updateInputValue,
    commitInputValue,
  };
};
