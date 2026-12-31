import i18n from '../i18n';
import {HASHKAFA_MAP, AREA_MAP} from './maps';
import {
  normalizeId,
  normalizeText,
  parseJsonArray,
  isFalseValue,
  isTrueValue,
} from './normalize';

export type ScoreResult = {
  score: number;
  reasons: string[];
};

export const addScore = (
  result: ScoreResult,
  points: number,
  reasonKey?: string,
) => {
  result.score += points;

  if (reasonKey) {
    result.reasons.push(i18n.t(reasonKey));
  }
};

export const scoreRange = (
  result: ScoreResult,
  range: [number, number] | null,
  targetValue: number,
  points: number,
  reasonKey: string,
) => {
  if (!range || !Number.isFinite(targetValue) || targetValue <= 0) {
    return;
  }

  if (targetValue >= range[0] && targetValue <= range[1]) {
    addScore(result, points, reasonKey);
  }
};

export const scoreCheckbox = (
  result: ScoreResult,
  preferredValues: string[],
  targetValue: unknown,
  points: number,
  reasonKey: string,
  map: Record<string, string> = {},
) => {
  if (!preferredValues.length || !targetValue) {
    return;
  }

  const normalizedTarget = normalizeId(targetValue, map);

  if (
    preferredValues
      .map(item => normalizeId(item, map))
      .includes(normalizedTarget)
  ) {
    addScore(result, points, reasonKey);
  }
};

export const scorePreference = (
  result: ScoreResult,
  preferredValue: unknown,
  targetValue: unknown,
  points: number,
  reasonKey: string,
  map: Record<string, string> = {},
) => {
  if (!preferredValue || !targetValue) {
    return;
  }

  const preferredValues = parseJsonArray(preferredValue);
  const normalizedPreferredValues = (
    preferredValues.length ? preferredValues : [String(preferredValue)]
  ).map(item => normalizeId(item, map));
  const normalizedTarget = normalizeId(targetValue, map);

  if (normalizedPreferredValues.includes(normalizedTarget)) {
    addScore(result, points, reasonKey);
  }
};

export const hasPreference = (
  preferredValue: unknown,
  targetValue: unknown,
  map: Record<string, string> = {},
) => {
  if (!preferredValue || !targetValue) {
    return false;
  }

  const preferredValues = parseJsonArray(preferredValue);
  const normalizedPreferredValues = (
    preferredValues.length ? preferredValues : [String(preferredValue)]
  ).map(item => normalizeId(item, map));
  const normalizedTarget = normalizeId(targetValue, map);

  return normalizedPreferredValues.includes(normalizedTarget);
};

export const getCityArea = (profile: any) => {
  const explicitArea =
    profile?.area || profile?.residentialArea || profile?.cityArea;

  if (explicitArea) {
    return normalizeId(explicitArea, AREA_MAP);
  }

  return '';
};

export const scoreOpenPreference = (
  result: ScoreResult,
  isOpenToTrait: unknown,
  targetHasTrait: unknown,
  points: number,
  reasonKey: string,
) => {
  if (!isFalseValue(isOpenToTrait)) {
    return;
  }

  if (isTrueValue(targetHasTrait)) {
    addScore(result, -points);
    return;
  }

  if (isFalseValue(targetHasTrait)) {
    addScore(result, points, reasonKey);
  }
};

export const isBaalTeshuva = (profile: any) => {
  if (String(profile?.hozerBitshoveAge || '').trim()) {
    return true;
  }
  const hashkafa = normalizeId(profile?.hashkafa, HASHKAFA_MAP);
  return hashkafa ? hashkafa === '4' : undefined;
};

export const scoreTextPreference = (
  result: ScoreResult,
  preferredValue: unknown,
  targetValue: unknown,
  points: number,
  reasonKey: string,
) => {
  const normalizedPreferred = normalizeText(preferredValue);
  const normalizedTarget = normalizeText(targetValue);

  if (
    normalizedPreferred &&
    normalizedTarget &&
    normalizedPreferred === normalizedTarget
  ) {
    addScore(result, points, reasonKey);
  }
};
