import React from 'react';
import {useWindowDimensions, View} from 'react-native';
import CustomText from '../CustomText/CustomText';
import {styles} from './CustomRange.style';
import {CustomRangeType} from './CustomRange.type';
import MultiSlider from '@ptomasroos/react-native-multi-slider';
import {useLanguage} from '../../utils/LanguageProvider';
import {useRangeState} from './useRangeState';
import CustomButton from '../CustomButton/CustomButton';
import RangeStepper from './RangeStepper';

const CustomRange = (props: CustomRangeType) => {
  const {
    isSmallSize = false,
    text,
    minRange = 0,
    maxRange = 10,
    step = 1,
    value,
    unsavedNotice,
    onChange,
  } = props;
  const {isRTL} = useLanguage();
  const {width} = useWindowDimensions();
  const sliderLength = Math.max(
    isSmallSize ? 140 : 190,
    Math.min(width - 140, isSmallSize ? 190 : 250),
  );

  const {
    rangeValues,
    inputValues,
    handleRangeChange,
    updateRangeValue,
    updateInputValue,
    commitInputValue,
  } = useRangeState({value, minRange, maxRange, step, onChange});

  const renderStepper = (index: 0 | 1) => {
    const stepperValue = rangeValues[index];
    const canDecrease =
      index === 0 ? stepperValue > minRange : stepperValue > rangeValues[0];
    const canIncrease =
      index === 0 ? stepperValue < rangeValues[1] : stepperValue < maxRange;

    return (
      <RangeStepper
        index={index}
        value={stepperValue}
        inputValue={inputValues[index] ?? String(stepperValue)}
        canDecrease={canDecrease}
        canIncrease={canIncrease}
        onDecrease={() => updateRangeValue(index, -1)}
        onIncrease={() => updateRangeValue(index, 1)}
        onChangeInput={updateInputValue}
        onBlurInput={commitInputValue}
      />
    );
  };

  return (
    <View style={[styles.container, isSmallSize && styles.smallContainer]}>
      <CustomText
        text={text}
        customStyle={[
          styles.label,
          isRTL ? styles.textRight : styles.textLeft,
        ]}
      />
      {unsavedNotice ? (
        <View style={styles.unsavedRow}>
          <CustomText text={unsavedNotice} customStyle={styles.unsavedText} />
          <CustomButton
            unstyled
            onPress={() => onChange?.(rangeValues)}
            style={styles.unsavedButton}>
            <CustomText
              text="rangeSaveSuggested"
              customStyle={styles.unsavedButtonText}
            />
          </CustomButton>
        </View>
      ) : null}
      <View style={styles.rangeContainer}>
        <View style={isSmallSize ? styles.smallRange : styles.range}>
          <MultiSlider
            values={rangeValues}
            sliderLength={sliderLength}
            onValuesChange={handleRangeChange}
            onValuesChangeFinish={handleRangeChange}
            min={minRange}
            max={maxRange}
            step={step}
            allowOverlap
            snapped
            markerStyle={styles.markerStyle}
            pressedMarkerStyle={styles.pressedMarkerStyle}
            selectedStyle={styles.selectedStyle}
          />
        </View>
        <View style={styles.stepperRow}>
          <View
            style={[
              isSmallSize ? styles.smallRangeText : styles.rangeText,
              isSmallSize && styles.left,
            ]}>
            {renderStepper(0)}
          </View>
          <View
            style={[
              isSmallSize ? styles.smallRangeText : styles.rangeText,
              isSmallSize && styles.right,
            ]}>
            {renderStepper(1)}
          </View>
        </View>
      </View>
    </View>
  );
};

export default CustomRange;
