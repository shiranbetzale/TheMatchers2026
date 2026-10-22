const Profile = require('../../models/Profile');
const {normalizeName, getProfileName} = require('./helpers');

async function resolvePartnerProfile(profile) {
  if (!profile || profile.partnerOutsideApp) {
    return null;
  }

  if (profile.partnerProfileId) {
    const partner = await Profile.findById(profile.partnerProfileId);

    if (partner) {
      return partner;
    }
  }

  const partnerName = normalizeName(profile.partnerName);

  if (!partnerName) {
    return null;
  }

  const profiles = await Profile.find({});

  return (
    profiles.find(
      item =>
        String(item.id) !== String(profile.id) &&
        normalizeName(getProfileName(item)) === partnerName,
    ) || null
  );
}

async function syncPartnerRelationship(profile, relationshipStatus) {
  if (relationshipStatus !== 'engaged' && relationshipStatus !== 'married') {
    return null;
  }

  const partner = await resolvePartnerProfile(profile);

  if (!partner) {
    return null;
  }

  partner.status = 'archived';
  partner.archivedReason = relationshipStatus;
  partner.relationshipStatus = relationshipStatus;
  partner.partnerName = getProfileName(profile);
  partner.partnerProfileId = profile.id;
  partner.partnerOutsideApp = false;
  partner.collaborationMatchmaker = profile.collaborationMatchmaker || '';

  if (!profile.partnerProfileId) {
    profile.partnerProfileId = partner.id;
    profile.partnerOutsideApp = false;
    await profile.save();
  }

  await partner.save();
  return partner;
}

async function syncPartnerMeeting(profile, previousPartner = null) {
  const meetingStatus = String(profile.meetingStatus || 'available');
  const isBusy = meetingStatus === 'busy';
  const currentPartner = await resolvePartnerProfile(profile);
  const partnerChanged =
    previousPartner &&
    (!currentPartner || String(previousPartner.id) !== String(currentPartner.id));

  if (partnerChanged) {
    previousPartner.meetingStatus = 'available';
    previousPartner.meetingDate = '';
    previousPartner.meetingTime = '';
    previousPartner.meetingLocation = '';
    previousPartner.partnerName = '';
    previousPartner.partnerProfileId = '';
    previousPartner.partnerOutsideApp = false;
    previousPartner.collaborationMatchmaker = '';
    previousPartner.meetingReminderDayFor = '';
    previousPartner.meetingReminderDaySentAt = undefined;
    previousPartner.meetingReminderHourFor = '';
    previousPartner.meetingReminderHourSentAt = undefined;
    await previousPartner.save();
  }

  const partner = currentPartner || (!isBusy ? previousPartner : null);

  if (!partner) {
    return null;
  }

  partner.meetingStatus = meetingStatus;
  partner.meetingDate = isBusy ? profile.meetingDate || '' : '';
  partner.meetingTime = isBusy ? profile.meetingTime || '' : '';
  partner.meetingLocation = isBusy ? profile.meetingLocation || '' : '';
  partner.partnerName = isBusy ? getProfileName(profile) : '';
  partner.partnerProfileId = isBusy ? profile.id : '';
  partner.partnerOutsideApp = false;
  partner.collaborationMatchmaker = isBusy
    ? profile.assignedMatchmaker || profile.collaborationMatchmaker || ''
    : '';
  partner.meetingReminderDayFor = '';
  partner.meetingReminderDaySentAt = undefined;
  partner.meetingReminderHourFor = '';
  partner.meetingReminderHourSentAt = undefined;

  await partner.save();

  if (isBusy && !profile.partnerProfileId) {
    profile.partnerProfileId = partner.id;
    profile.partnerOutsideApp = false;
    await profile.save();
  }

  return partner;
}

module.exports = {
  resolvePartnerProfile,
  syncPartnerRelationship,
  syncPartnerMeeting,
};
