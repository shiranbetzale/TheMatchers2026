export type CustomRangeType = {
  minRange: number;
  maxRange: number;
  step: number;
  text: string;
  isSmallSize?: boolean;
  value?: number[];
  // Given while nothing is stored: the values shown are only a suggestion.
  unsavedNotice?: string;
  onChange?: (values: number[]) => void;
};
