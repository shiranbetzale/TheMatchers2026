import {Option} from '../../utils/FormFields.type';

// When a candidate is restored from the archive, the marital status is cleared
// but the children count is kept. Show only the statuses that fit that count:
// with children -> widowed+ / divorced+, without children -> single / widowed / divorced.
const STATUS_LABELS_WITH_CHILDREN = [
  'widowedWithChildrenStatus',
  'divorcedWithChildrenStatus',
];
const STATUS_LABELS_WITHOUT_CHILDREN = [
  'singleStatus',
  'widowedStatus',
  'divorcedStatus',
];

export const getRestoreStatusOptions = (
  options: Option[],
  countOfChildren?: string,
): Option[] => {
  const hasChildren = Number(countOfChildren) > 0;
  const allowedLabels = hasChildren
    ? STATUS_LABELS_WITH_CHILDREN
    : STATUS_LABELS_WITHOUT_CHILDREN;

  return options.filter(option => allowedLabels.includes(option.label));
};
