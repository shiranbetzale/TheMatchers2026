import {parseRange, normalizeGender, normalizeHeight, isWithinRange} from './normalize';

export const isBasicMatchCompatible = (source: any, target: any) => {
  const sourceGender = normalizeGender(source?.gender);
  const targetGender = normalizeGender(target?.gender);

  if (!sourceGender || !targetGender || sourceGender === targetGender) {
    return false;
  }

  const sourceAge = Number(source?.age);
  const targetAge = Number(target?.age);
  const sourceAgeRange = parseRange(source?.matchRangeAges);
  const targetAgeRange = parseRange(target?.matchRangeAges);
  const agesMatch =
    isWithinRange(targetAge, sourceAgeRange) &&
    (!targetAgeRange || isWithinRange(sourceAge, targetAgeRange));

  if (!agesMatch) {
    return false;
  }

  const sourceHeight = normalizeHeight(source?.hight || source?.height);
  const targetHeight = normalizeHeight(target?.hight || target?.height);
  const sourceHeightRange = parseRange(source?.matchRangeHeights);
  const targetHeightRange = parseRange(target?.matchRangeHeights);

  return (
    sourceAge > 0 &&
    sourceHeight > 0 &&
    isWithinRange(targetHeight, sourceHeightRange) &&
    (!targetHeightRange || isWithinRange(sourceHeight, targetHeightRange))
  );
};
