import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {formatHebrewDate, normalizeMeetingTime} from '../../utils/generalFunction';

const formatGregorianShortDate = (date: Date, locale: string) =>
  date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'numeric',
  });

const formatHebrewDateWithoutYear = (date: Date) =>
  formatHebrewDate(date).replace(/\s+\S+$/, '');

export const formatMeetingDayTitle = (
  value: string | undefined,
  language: string,
  fallback: string,
) => {
  if (!value) {
    return fallback;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return fallback;
  }

  const locale = language === 'he' ? 'he-IL' : 'en-US';
  const weekday = date.toLocaleDateString(locale, {weekday: 'long'});

  if (language === 'he') {
    return `${weekday} ${formatHebrewDateWithoutYear(date)} ${formatGregorianShortDate(date, locale)}`;
  }

  return `${weekday}, ${date.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  })}`;
};

export const getMeetingDayKey = (value: string) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

export const getMeetingPairKey = (meeting: MatchCardType) => {
  const profileIds = [meeting.profileId, meeting.partnerProfileId]
    .map(value => String(value || '').trim())
    .filter(Boolean)
    .sort();

  if (profileIds.length === 2) {
    return profileIds.join('|');
  }

  return [meeting.name, meeting.partnerName]
    .map(value =>
      String(value || '')
        .trim()
        .toLowerCase(),
    )
    .filter(Boolean)
    .sort()
    .join('|');
};

export const isMeetingTomorrow = (dateValue: string) => {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return getMeetingDayKey(dateValue) === getMeetingDayKey(tomorrow.toISOString());
};

export const isMeetingThisWeek = (dateValue: string) => {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(today);
  endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
  endOfWeek.setHours(23, 59, 59, 999);

  const meetingDate = new Date(date);
  meetingDate.setHours(0, 0, 0, 0);

  return meetingDate >= today && meetingDate <= endOfWeek;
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
