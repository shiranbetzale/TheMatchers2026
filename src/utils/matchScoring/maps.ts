import matchFormArray from '../MatchFormFields';

// Checkboxes store option IDs, while single selections can store label keys.
export const optionIds = (fieldId: string): Record<string, string> => {
  const field = matchFormArray.find(item => item.id === fieldId);
  return Object.fromEntries(
    (field?.options ?? []).flatMap(option =>
      [option.label, ...Object.values(option.genderLabels ?? {})].map(label => [
        label,
        String(option.id),
      ]),
    ),
  );
};

export const STATUS_MAP: Record<string, string> = {
  single: '1',
  singlestatus: '1',
  widower: '2',
  widowedstatus: '2',
  divorced: '3',
  divorcedstatus: '3',
  widowerwithchildren: '4',
  widowedwithchildrenstatus: '4',
  divorcedwithchildren: '5',
  divorcedwithchildrenstatus: '5',
};

export const HASHKAFA_MAP: Record<string, string> = {
  ...optionIds('matchHashkafa'),
  religious: '1',
  religiousstatus: '1',
  haredi: '2',
  haredistatus: '2',
  modernharedi: '3',
  modernharedistatus: '3',
  baalteshuva: '4',
  baalteshuvastatus: '4',
  datileumi: '5',
  datileumistatus: '5',
};

export const ZEREM_MAP: Record<string, string> = {
  hasidic: '1',
  litvish: '2',
  lithuanian: '2',
  sephardic: '3',
  sephardiccommunity: '3',
};

export const AREA_MAP: Record<string, string> = {
  centralarea: '1',
  center: '1',
  mercaz: '1',
  southernarea: '2',
  south: '2',
  darom: '2',
  northernarea: '3',
  north: '3',
  tzafon: '3',
  jerusalemarea: '4',
  jerusalem: '4',
  yerushalayim: '4',
  shfelaarea: '5',
  shfela: '5',
};
