import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {getDefaultProfileImage, normalizeMeetingTime} from '../../utils/generalFunction';
import {SelectOptionWithValue} from './MatchCardsScreen.type';

export const normalizePhone = (value: unknown) =>
  String(value || '').replace(/\D/g, '');

export const getCardId = (
  card: Partial<MatchCardType> & Record<string, unknown>,
) => String(card.profileId || card.id || card._id || '').trim();

export const getMatchProfileId = (value: unknown) =>
  value && typeof value === 'object'
    ? getCardId(value as Partial<MatchCardType> & Record<string, unknown>)
    : String(value || '').trim();

export const normalizeGender = (value: unknown) => {
  const gender = String(value || '')
    .trim()
    .toLowerCase();

  if (gender === '1' || gender === 'male' || gender === 'זכר') {
    return 'male';
  }

  if (gender === '2' || gender === 'female' || gender === 'נקבה') {
    return 'female';
  }

  return '';
};

export const buildMatchmakerOptions = (
  profiles: any[],
  users: any[],
): SelectOptionWithValue[] => {
  const matchmakerMap = new Map<string, string>();

  users.forEach((user: any) => {
    const userId = String(user.id || user._id || '').trim();
    const userName = String(user.fullName || user.name || '').trim();
    const userRole = String(user.role || '').trim();

    if (
      userId &&
      userName &&
      (userRole === 'matchmaker' || userRole === 'admin')
    ) {
      matchmakerMap.set(userId, userName);
    }
  });

  profiles.forEach((profile: any) => {
    const assignedMatchmaker = String(profile.assignedMatchmaker || '').trim();
    const matcherName = String(profile.matcherName || '').trim();

    if (assignedMatchmaker && matcherName) {
      matchmakerMap.set(assignedMatchmaker, matcherName);
    }
  });

  return Array.from(matchmakerMap.entries()).map(
    ([matchmakerId, matcherName], index) => ({
      id: index + 1,
      name: 'collaborationMatchmaker',
      label: matcherName,
      value: matchmakerId,
    }),
  );
};

export const buildMatchmakerEmailMap = (users: any[]) =>
  users.reduce<Record<string, string>>((acc, user: any) => {
    const userId = String(user.id || user._id || '').trim();
    const userEmail = String(user.email || '').trim();

    if (userId && userEmail) {
      acc[userId] = userEmail;
    }

    return acc;
  }, {});

export const DEFAULT_CURRENT_CARD: MatchCardType = {
  gender: 'female',
  name: 'XXX',
  age: 32,
  height: '1.57',
  status: 'widower',
  numOfChildren: 5,
  city: 'cityBneiBrak',
  images: [getDefaultProfileImage('female')],
  mail: '',
  phone: '',
  matcherPhone: '',
  matcherName: '',
  meetingStatus: 'available',
};

export const isValidMeetingTime = (value?: string) => {
  if (!value) {
    return true;
  }

  return normalizeMeetingTime(value) === value;
};

export const isMeetingDateTimeInPast = (
  dateValue?: string,
  timeValue?: string,
) => {
  const normalizedTime = normalizeMeetingTime(timeValue);

  if (!dateValue || !normalizedTime) {
    return false;
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const [hours, minutes] = normalizedTime.split(':').map(Number);
  const meetingDateTime = new Date(date);
  meetingDateTime.setHours(hours, minutes, 0, 0);

  return meetingDateTime.getTime() <= Date.now();
};
