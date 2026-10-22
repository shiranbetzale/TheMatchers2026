import {MatchCardType} from '../MatchCard/MatchCard.type';

type detail = {
  text: string;
  info: string | number;
};

export type SelectedCardType = {
  card: MatchCardType;
  details: detail[];
  onMeetingPress?: () => void;
  isShowMeetingButton?: boolean;
  isShowActions?: boolean;
};
