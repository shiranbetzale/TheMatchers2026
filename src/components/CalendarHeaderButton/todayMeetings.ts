import {getMeetingDayKey} from '../../screens/MeetingCalendarScreen/MeetingCalendarScreen.helpers';
import {SessionUser} from '../../services/session';

const normalizePhone = (value: unknown) =>
  String(value || '').replace(/\D/g, '');

// True when the user has at least one busy meeting dated today that they can
// see in the calendar. Same visibility rules as the calendar screen: admins see
// all meetings, matchmakers see meetings they are assigned to.
export const hasMeetingToday = (
  profiles: Record<string, unknown>[],
  user: SessionUser,
  now: Date = new Date(),
) => {
  const todayKey = getMeetingDayKey(now.toISOString());
  const userPhone = normalizePhone(user.phone);
  const byId = new Map(
    profiles.map(profile => [String(profile._id || profile.id || ''), profile]),
  );

  return profiles.some(profile => {
    if (profile.meetingStatus !== 'busy' || !profile.meetingDate) {
      return false;
    }

    if (getMeetingDayKey(String(profile.meetingDate)) !== todayKey) {
      return false;
    }

    // As in the calendar: a link the partner no longer returns is out of date.
    const partner = byId.get(String(profile.partnerProfileId || ''));

    if (
      profile.partnerProfileId &&
      partner &&
      String(partner.partnerProfileId || '') !==
        String(profile._id || profile.id || '')
    ) {
      return false;
    }

    if (user.role === 'admin') {
      return true;
    }

    if (user.role === 'matchmaker') {
      return (
        normalizePhone(profile.matcherPhone) === userPhone ||
        profile.assignedMatchmaker === user.id ||
        profile.collaborationMatchmaker === user.id
      );
    }

    return false;
  });
};
