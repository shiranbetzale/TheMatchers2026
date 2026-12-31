import {MatchCardType} from '../../components/MatchCard/MatchCard.type';

export type ChildItem = {
  card: MatchCardType;
  isArchived: boolean;
};

// The main photo of the candidate; the card falls back to the default avatar
// when there is no usable photo.
export const getCandidateImage = ({card}: ChildItem) => {
  const images = (card.images || []).filter(image => Boolean(image));
  const mainIndex =
    typeof card.mainImageIndex === 'number' &&
    card.mainImageIndex >= 0 &&
    card.mainImageIndex < images.length
      ? card.mainImageIndex
      : 0;

  return images[mainIndex] || '';
};

// Translation key for the status badge of one child profile.
export const getChildStatusKey = ({card, isArchived}: ChildItem) => {
  const relationshipStatus = String(card.relationshipStatus || '');

  if (relationshipStatus === 'engaged') {
    return 'childStatusEngaged';
  }

  if (relationshipStatus === 'married') {
    return 'childStatusMarried';
  }

  return isArchived ? 'childStatusArchived' : 'childStatusActive';
};

// Children still in the matching pool come first; archived children follow.
export const sortChildren = (items: ChildItem[]) => {
  const rank = (item: ChildItem) =>
    getChildStatusKey(item) === 'childStatusActive' ? 0 : 1;

  return [...items].sort((a, b) => rank(a) - rank(b));
};

// Ids are the only way to tell children apart: several children can share one
// phone number. A card without an id cannot be edited, so it is not listed.
export const hasChildId = ({card}: ChildItem) => Boolean(card.profileId);
