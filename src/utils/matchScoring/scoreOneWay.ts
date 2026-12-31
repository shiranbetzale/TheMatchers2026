import {withApplicablePreferences} from '../MatchFormFields/applicablePreferences';
import {isChildrenCountApplicable} from '../MatchFormFields/childrenCount';
import {getMaritalStatusId} from '../maritalStatus';
import {STATUS_MAP, HASHKAFA_MAP, ZEREM_MAP, AREA_MAP} from './maps';
import {
  normalizeId,
  normalizeHeight,
  normalizeCity,
  isTrueValue,
  parseRange,
  parseJsonArray,
} from './normalize';
import {
  ScoreResult,
  addScore,
  scoreRange,
  scoreCheckbox,
  scorePreference,
  hasPreference,
  scoreOpenPreference,
  scoreTextPreference,
  getCityArea,
  isBaalTeshuva,
} from './scoreHelpers';

export const scoreOneWay = (candidate: any, target: any) => {
  const source: any = withApplicablePreferences(candidate);
  const result: ScoreResult = {score: 0, reasons: []};

  scoreRange(
    result,
    parseRange(source.matchRangeAges),
    Number(target.age),
    18,
    'matchReasonAge',
  );
  scoreRange(
    result,
    parseRange(source.matchRangeHeights),
    normalizeHeight(target.hight || target.height),
    14,
    'matchReasonHeight',
  );

  const targetStatus = getMaritalStatusId(target);

  scoreCheckbox(
    result,
    parseJsonArray(source.matchStatus),
    targetStatus,
    14,
    'matchReasonStatus',
    STATUS_MAP,
  );

  const targetChildren = Number(target.countOfChildren);
  // A count left over from an earlier status selection is ignored.
  const childrenRange = isChildrenCountApplicable(source)
    ? parseRange(source.matchCountOfChildren)
    : null;

  if (
    (targetStatus === '4' || targetStatus === '5') &&
    childrenRange &&
    Number.isFinite(targetChildren) &&
    targetChildren >= childrenRange[0] &&
    targetChildren <= childrenRange[1]
  ) {
    addScore(result, 8, 'matchReasonChildren');
  }

  scoreCheckbox(
    result,
    parseJsonArray(source.matchHashkafa),
    target.hashkafa,
    12,
    'matchReasonHashkafa',
    HASHKAFA_MAP,
  );
  scorePreference(
    result,
    source.matchZerem,
    target.zerem,
    8,
    'matchReasonCommunity',
    ZEREM_MAP,
  );
  scoreTextPreference(
    result,
    source.matchHasidut,
    target.hasidut,
    5,
    'matchReasonHasidut',
  );
  scoreTextPreference(
    result,
    source.matchTribe,
    target.tribe,
    5,
    'matchReasonEthnicCommunity',
  );

  const targetArea = getCityArea(target);
  const isPreferredArea = hasPreference(source.matchArea, targetArea, AREA_MAP);

  if (isPreferredArea) {
    addScore(result, 7, 'matchReasonArea');
  }

  if (
    isTrueValue(target.isStayInCurrentLocation) &&
    normalizeCity(source.city) === normalizeCity(target.city)
  ) {
    addScore(result, 4, 'matchReasonStayInArea');
  }

  scoreCheckbox(
    result,
    parseJsonArray(source.matchWhatWorks),
    target.whatWorks,
    8,
    'matchReasonOccupation',
  );
  scoreCheckbox(
    result,
    parseJsonArray(source.matchEducation),
    target.education,
    7,
    'matchReasonEducation',
  );
  scoreCheckbox(
    result,
    parseJsonArray(source.matchBodyStructure),
    target.bodyStructure,
    6,
    'matchReasonBodyType',
  );
  scoreCheckbox(
    result,
    parseJsonArray(source.matchTypeOfPhone),
    target.typeOfPhone,
    4,
    'matchReasonPhoneType',
  );

  if (['3', 'noMatter'].includes(normalizeId(source.matchSkinColor))) {
    addScore(result, 2);
  } else {
    scorePreference(
      result,
      source.matchSkinColor,
      target.skinColor,
      4,
      'matchReasonSkinTone',
    );
  }

  scoreCheckbox(
    result,
    parseJsonArray(source.matchBeardType),
    target.beardType,
    4,
    'matchReasonBeard',
  );
  scoreCheckbox(
    result,
    parseJsonArray(source.matchClothes),
    target.clothes,
    4,
    'matchReasonClothes',
  );

  scoreOpenPreference(
    result,
    source.matchIsWantSmoker,
    target.isSmoker,
    5,
    'matchReasonNonSmoker',
  );
  scoreOpenPreference(
    result,
    source.matchIsWantCohen,
    target.isCohen,
    4,
    'matchReasonCohen',
  );
  scoreOpenPreference(
    result,
    source.matchIsGer,
    target.isGer,
    5,
    'matchReasonGer',
  );
  scoreOpenPreference(
    result,
    source.matchIsHozerBitshuva,
    isBaalTeshuva(target),
    4,
    'matchReasonBaalTeshuva',
  );
  scoreOpenPreference(
    result,
    source.matchIsVaccinatedCorona,
    target.isVaccinatedCorona,
    3,
    'matchReasonVaccination',
  );
  scoreOpenPreference(
    result,
    source.matchIsWantNationalService,
    target.isNationalService,
    3,
    'matchReasonNationalService',
  );
  scoreOpenPreference(
    result,
    source.matchIsWantArmy,
    target.isServedInArmy,
    3,
    'matchReasonArmy',
  );
  scoreOpenPreference(
    result,
    source.matchIsDrivingLicense,
    target.isHasDrivingLicense,
    3,
    'matchReasonDrivingLicense',
  );
  scoreOpenPreference(
    result,
    source.matchIsWantOrphan,
    target.isOrphan,
    4,
    'matchReasonOrphan',
  );
  scoreOpenPreference(
    result,
    source.matchIsWantDivorcedParents,
    target.hasDivorcedParents,
    4,
    'matchReasonDivorcedParents',
  );

  return result;
};
