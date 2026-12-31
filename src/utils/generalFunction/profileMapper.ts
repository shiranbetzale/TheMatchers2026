import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {BackendProfile} from './types';
import {parsePositiveNumber} from './stringUtils';
import {normalizeGender, getDefaultProfileImage} from './genderUtils';
import {normalizeImages} from './imageUtils';
import {normalizeMeetingTime} from './timeUtils';
import {
  getRelationshipStatus,
  normalizeProfileStatus,
  getProfileCardStatus,
} from './profileStatus';

const parseMainImageIndex = (value: unknown) => {
  const index = Number.parseInt(String(value ?? ''), 10);

  return Number.isInteger(index) && index >= 0 ? index : undefined;
};

export const mapProfileToCard = (profile: BackendProfile): MatchCardType => {
  const relationshipStatus = getRelationshipStatus(profile);
  const normalizedImages = normalizeImages(profile.images);
  const gender = normalizeGender(profile.gender) ?? 'female';
  const height = profile.height ?? profile.hight;

  return {
    profileId: String(profile._id || profile.id || ''),
    createdAt: profile.createdAt ? String(profile.createdAt) : undefined,
    name: profile.fullName || profile.name || '—',
    age: parsePositiveNumber(profile.age),
    height: height ? String(height) : '',
    status: getProfileCardStatus(profile),
    ...(profile.archivedReason === 'pending_status'
      ? {pendingStatusUpdate: true}
      : {}),
    maritalStatus:
      normalizeProfileStatus(profile.maritalStatus) ||
      normalizeProfileStatus(profile.familyStatus) ||
      normalizeProfileStatus(profile.status),
    images: normalizedImages.length
      ? normalizedImages
      : [getDefaultProfileImage(gender)],
    mainImageIndex: parseMainImageIndex(profile.mainImageIndex),
    numOfChildren: parsePositiveNumber(profile.countOfChildren),
    gender,
    phone: String(profile.phone || ''),
    matcherPhone: String(profile.matcherPhone || ''),
    matcherMail: profile.matcherMail,
    matcherName: profile.matcherName,
    mail: profile.mail,
    city: profile.city,
    tribe: profile.tribe ? String(profile.tribe) : undefined,
    hashkafa: profile.hashkafa ? String(profile.hashkafa) : undefined,
    whatWorks: profile.whatWorks ? String(profile.whatWorks) : undefined,
    education: profile.education ? String(profile.education) : undefined,
    importantInfo: profile.importantInfo
      ? String(profile.importantInfo)
      : undefined,
    familyInfo: profile.familyInfo ? String(profile.familyInfo) : undefined,
    matchImportantInfo: profile.matchImportantInfo
      ? String(profile.matchImportantInfo)
      : undefined,
    helpWithMoney: profile.helpWithMoney
      ? String(profile.helpWithMoney)
      : undefined,
    helpWithMoneyDetails: profile.helpWithMoneyDetails
      ? String(profile.helpWithMoneyDetails)
      : undefined,
    hobbies: profile.hobbies ? String(profile.hobbies) : undefined,
    relationshipStatus,
    partnerProfileId: profile.partnerProfileId
      ? String(profile.partnerProfileId)
      : undefined,
    partnerName: profile.partnerName,
    partnerOutsideApp: Boolean(profile.partnerOutsideApp),
    assignedMatchmaker: profile.assignedMatchmaker
      ? String(profile.assignedMatchmaker)
      : undefined,
    offered: Boolean(profile.offered),
    met: Boolean(profile.met),
    isShowInfoButtons: false,
    isShowMeetingInfo: false,
    collaborationMatchmaker: profile.collaborationMatchmaker
      ? String(profile.collaborationMatchmaker)
      : undefined,
    meetingStatus:
      profile.meetingStatus === 'busy' || profile.meetingStatus === 'available'
        ? profile.meetingStatus
        : 'available',
    meetingDate: profile.meetingDate ? String(profile.meetingDate) : undefined,
    meetingTime: normalizeMeetingTime(profile.meetingTime),
    meetingLocation: profile.meetingLocation
      ? String(profile.meetingLocation)
      : undefined,
  };
};
