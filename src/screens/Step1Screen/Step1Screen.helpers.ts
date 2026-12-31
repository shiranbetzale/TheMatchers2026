const IGNORED_INPUT_KEYS = new Set(['phone', 'matcherPhone']);

// True when the candidate has typed or chosen something that differs from the
// new-candidate defaults. Default values (such as gender 'male') are not input,
// and phone numbers are handled separately, so neither blocks a draft restore.
export const hasCandidateInput = (
  values: Record<string, string>,
  defaults: Record<string, string> = {},
) =>
  Object.entries(values).some(([key, value]) => {
    if (IGNORED_INPUT_KEYS.has(key) || key.endsWith('OptionId')) {
      return false;
    }

    const text = String(value ?? '').trim();

    if (!text) {
      return false;
    }

    return text !== String(defaults[key] ?? '').trim();
  });

export const getGenderDependentResetValues = () => ({
  status: '',
  statusOptionId: '',
  countOfChildren: '',
  hasChildCustody: '',
  childCustody: '',
  typeOfHeadCover: '',
  typeOfHeadCoverOptionId: '',
  hashkafa: '',
  hashkafaOptionId: '',
  hozerBitshoveAge: '',
  isGer: '',
  isCohen: '',
  whatWorks: '',
  whatWorksOptionId: '',
  isServedInArmy: '',
  isNationalService: '',
  smallYeshiva: '',
  BigYeshiva: '',
  kibutz: '',
  colel: '',
  nameOfWork: '',
  whatLearning: '',
  education: '',
  highSchoolName: '',
  seminarName: '',
  beardType: '',
  beardTypeOptionId: '',
  clothes: '',
  clothesOptionId: '',
  matchStatus: '',
  matchStatusOptionId: '',
  matchCountOfChildren: '',
  matchHashkafa: '',
  matchHashkafaOptionId: '',
  matchIsWantSmoker: '',
  matchIsWantCohen: '',
  matchIsGer: '',
  matchIsHozerBitshuva: '',
  matchIsVaccinatedCorona: '',
  matchIsWantNationalService: '',
  matchIsWantArmy: '',
  matchIsWantOrphan: '',
  matchIsWantDivorcedParents: '',
  matchIsDrivingLicense: '',
  matchWhatWorks: '',
  matchWhatWorksOptionId: '',
  matchEducation: '',
  matchEducationOptionId: '',
  matchBeardType: '',
  matchBeardTypeOptionId: '',
  matchClothes: '',
  matchClothesOptionId: '',
});

// The values Step 1 sends when an option of a selector is chosen.
export const getOptionSelectionValues = (
  option: {id: number; name: string; label: string},
  currentGenderOptionId?: string,
): Record<string, string> => ({
  // Tapping the already selected gender must not clear the answers that depend
  // on it.
  ...(option.name === 'gender' &&
  String(option.id) !== String(currentGenderOptionId || '')
    ? getGenderDependentResetValues()
    : {}),
  [option.name]: option.label,
  [`${option.name}OptionId`]: String(option.id),
  ...(option.name === 'zerem' && option.id !== 1 ? {hasidut: ''} : {}),
  ...(option.name === 'zerem' && option.id !== 3 ? {tribe: ''} : {}),
});
