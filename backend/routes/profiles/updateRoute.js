const Profile = require('../../models/Profile');
const {requireAuth} = require('../../middleware/auth');
const {
  assertProfileAccess,
  assertCanLinkPartner,
  assertPartnerNamed,
  assertCanEditPersonalFields,
  assertNoDuplicateCandidate,
  lockCandidate,
  resolveActiveMatchmaker,
  isSettled,
  canAdministerCard,
  createAccessError,
} = require('./helpers');
const {
  applyMeetingChange,
  isActiveMeeting,
  findPairMatchId,
  meetingFieldsFor,
  stagePairMatch,
} = require('../../services/meetingPairs');
const {hasCompletedMeeting} = require('../matches/helpers');
const {pickProfileFields} = require('./fields');
const {applyNameParts} = require('./nameParts');
const {assertRequiredGroups} = require('./requiredGroups');
const {
  assertOwnedImageReferences,
  deleteUnreferencedImages,
  refsOf,
} = require('../../services/profileImages');
const {redactForLog} = require('../../services/logRedaction');
const {enrichProfilesWithMatcher} = require('./enrichment');
const {
  PENDING_STATUS,
  prepareRestore,
  resolvePartnerProfile,
  syncPartnerRelationship,
  syncPartnerMeeting,
  unlinkPartner,
} = require('./partnerSync');
const {notifyRelationshipStatusOnce} = require('./notifications');
const {ProfileWriteSet} = require('./writeSet');
const {
  getMeetingDateTime,
  getMeetingSnapshot,
} = require('../../services/meetingReminders/meetingTime');
const {sendMeetingScheduledNotification} = require('../../services/meetingReminders');

function updateRoute(router) {
  router.put(
    '/:id',
    requireAuth(['admin', 'matchmaker', 'user']),
    async (req, res, next) => {
      let releaseCandidate = null;
      try {
        // The document written is always the one named by the route, and only
        // after the caller has been checked against it.
        const writes = new ProfileWriteSet();
        const found = await Profile.findById(req.params.id);

        assertProfileAccess(req.user, found);
        const profile = writes.register(found);
        const context = {user: req.user, writes};
        // Decided on the card as stored, before the request changes it.
        const mayAdminister = canAdministerCard(req.user, profile);
        const storedCollaborator = String(profile.collaborationMatchmaker || '');

        const previousRelationshipStatus = String(
          profile.relationshipStatus || '',
        );
        const wasArchived = profile.status === 'archived';
        const previousPartnerId = String(profile.partnerProfileId || '');
        const hasMeetingUpdate =
          Object.prototype.hasOwnProperty.call(req.body, 'meetingDate') ||
          Object.prototype.hasOwnProperty.call(req.body, 'meetingTime') ||
          Object.prototype.hasOwnProperty.call(req.body, 'meetingStatus');
        context.meeting = hasMeetingUpdate;
        // Only a partner that is linked back can be changed or released.
        const previousMeetingPartner =
          hasMeetingUpdate || previousPartnerId
            ? await resolvePartnerProfile(profile, context, {linkedOnly: true})
            : null;
        // Read before any change is applied to the loaded documents.
        const previousMeetingPartnerLinkedToMe =
          Boolean(previousMeetingPartner) &&
          String(previousMeetingPartner.partnerProfileId || '') ===
            String(profile.id);
        const previousMeeting = {
          meetingStatus: profile.meetingStatus,
          meetingDate: profile.meetingDate,
          meetingTime: profile.meetingTime,
          meetingLocation: profile.meetingLocation,
        };
        const previousMeetingSnapshot = hasMeetingUpdate
          ? getMeetingSnapshot(profile)
          : null;
        const reschedule = req.body?.reschedule === true;

        // Only allowlisted fields are applied: no id, owner or bookkeeping.
        const updates = pickProfileFields(req.body);
        applyNameParts(updates, profile);

        // Optional fields may be emptied. The name and phone identify the
        // candidate and may not.
        const isBlank = value => !String(value ?? '').trim();
        // An old card may hold its name only in `name`.
        const blanksName =
          ('fullName' in updates && isBlank(updates.fullName)) ||
          ('name' in updates &&
            isBlank(updates.name) &&
            isBlank(updates.fullName ?? profile.fullName));

        for (const [field, isMissing] of [
          ['fullName', blanksName],
          ['phone', 'phone' in updates && isBlank(updates.phone)],
        ]) {
          if (isMissing) {
            const error = new Error(`Missing required field: ${field}`);
            error.status = 400;
            error.field = field;
            throw error;
          }
        }

        if (req.user.role === 'user') {
          // Account holders cannot reassign matchmakers or change matcher details.
          delete updates.assignedMatchmaker;
          delete updates.collaborationMatchmaker;
          delete updates.matcherName;
          delete updates.matcherPhone;
          delete updates.matcherMail;
        } else {
          // Matcher details always come from the assigned matchmaker's account,
          // never from the request. A new assignment or collaborator must be an
          // active matchmaker or admin.
          delete updates.matcherName;
          delete updates.matcherPhone;
          delete updates.matcherMail;

          if (
            'assignedMatchmaker' in updates &&
            String(updates.assignedMatchmaker || '') !== String(profile.assignedMatchmaker || '')
          ) {
            const assigned = await resolveActiveMatchmaker(updates.assignedMatchmaker);
            updates.assignedMatchmaker = String(assigned.id);
            updates.matcherName = assigned.fullName || '';
            updates.matcherPhone = assigned.phone || '';
            updates.matcherMail = assigned.email || '';
          } else {
            delete updates.assignedMatchmaker;
          }

          if (!mayAdminister && 'collaborationMatchmaker' in updates) {
            const requested = String(updates.collaborationMatchmaker || '');
            // A collaborator may leave the card, but not choose who follows.
            const isLeaving =
              !requested && storedCollaborator === String(req.user.id);

            if (requested !== storedCollaborator && !isLeaving) {
              // The app sends the field with every meeting save, so there it
              // is ignored and the meeting itself still goes through.
              if (!hasMeetingUpdate) {
                throw createAccessError(
                  'Only the assigned matchmaker can change the collaborator',
                  'collaborator_change_forbidden',
                  403,
                );
              }
              delete updates.collaborationMatchmaker;
            }
          }

          if (updates.collaborationMatchmaker) {
            const collaborator = await resolveActiveMatchmaker(updates.collaborationMatchmaker);
            updates.collaborationMatchmaker = String(collaborator.id);
          }
        }

        // Only a changed link is checked: an unchanged link is re-sent by the
        // wizard on every edit, and a stale one must not block unrelated edits.
        const isPartnerLinkChanged =
          Boolean(updates.partnerProfileId) &&
          String(updates.partnerProfileId) !==
            String(profile.partnerProfileId || '');

        if (isPartnerLinkChanged) {
          const partner = await Profile.findById(
            String(updates.partnerProfileId),
          );
          assertCanLinkPartner(req.user, profile, partner, {
            forMeeting: schedulesMeeting(updates),
          });
        }

        // Photos already on the profile may stay, and photos uploaded by this
        // account may be added. Anything else is refused. The stored value is
        // the canonical reference.
        const previousRefs = refsOf(profile);

        if ('images' in updates) {
          updates.images = assertOwnedImageReferences({
            urls: updates.images,
            ownerId: req.user.id,
            allowedUrls: profile.images,
          });
        }

        // Personal details are checked against the stored profile before any
        // field is applied, so a refused edit changes nothing.
        assertCanEditPersonalFields(req.user, profile, updates);
        assertRequiredGroups(updates, profile);

        if (!mayAdminister) {
          assertNoArchiveChange(updates, profile);
        }

        const pendingStatus = wasArchived && profile.archivedReason === PENDING_STATUS;
        const restoring = wasArchived && updates.status === 'active' &&
          !['engaged', 'married'].includes(updates.relationshipStatus);
        if (restoring) {
          prepareRestore(profile, context, updates.maritalStatus);
          updates.relationshipStatus = '';
          updates.archivedReason = '';
          updates.partnerProfileId = '';
          updates.partnerName = '';
          updates.partnerOutsideApp = false;
        } else if (pendingStatus) {
          // Editing unrelated details must never publish a waiting card.
          updates.status = 'archived';
          updates.archivedReason = PENDING_STATUS;
        } else if (wasArchived && ['engaged', 'married'].includes(previousRelationshipStatus) &&
            'relationshipStatus' in updates && !['engaged', 'married'].includes(updates.relationshipStatus)) {
          throw createAccessError('Restore with a current status', 'restore_status_required', 400);
        }

        // Renaming a candidate or changing their phone must not create a second
        // copy of an existing candidate. Checked only when name or phone changes,
        // so an unrelated edit of an older record is not blocked.
        const identityChanged =
          ('fullName' in updates && updates.fullName !== profile.fullName) ||
          ('phone' in updates && updates.phone !== profile.phone);

        if (identityChanged) {
          const identity = {
            fullName: 'fullName' in updates ? updates.fullName : profile.fullName,
            phone: 'phone' in updates ? updates.phone : profile.phone,
          };
          // Held until the change is saved (released below).
          releaseCandidate = await lockCandidate(identity);
          await assertNoDuplicateCandidate(identity, {excludeId: profile.id});
        }

        const keptRefs = new Set(updates.images ?? previousRefs);
        const removedRefs = previousRefs.filter(ref => !keptRefs.has(ref));

        Object.assign(profile, updates);

        // Reminders restart only when the meeting itself changes. A re-save of the
        // same meeting keeps the reminders already sent.
        if (hasMeetingUpdate && getMeetingSnapshot(profile) !== previousMeetingSnapshot) {
          profile.meetingReminderDayFor = '';
          profile.meetingReminderDaySentAt = undefined;
          profile.meetingReminderHourFor = '';
          profile.meetingReminderHourSentAt = undefined;
        }

        const relationshipStatus = String(profile.relationshipStatus || '');

        if (
          relationshipStatus === 'engaged' ||
          relationshipStatus === 'married'
        ) {
          profile.status = 'archived';
          profile.archivedReason = relationshipStatus;
        } else if (wasArchived && (!mayAdminister || (pendingStatus && !restoring))) {
          // Saving an archived card must not restore it.
          profile.status = 'archived';
        } else if (profile.status === 'archived') {
          profile.status = 'active';
          profile.archivedReason = '';
          profile.relationshipStatus = '';
          profile.partnerName = '';
          profile.partnerProfileId = '';
          profile.partnerOutsideApp = false;
          profile.collaborationMatchmaker = '';
          profile.relationshipNotifiedStatus = '';
          profile.relationshipNotifiedAt = undefined;
        } else if (!relationshipStatus) {
          profile.relationshipNotifiedStatus = '';
          profile.relationshipNotifiedAt = undefined;
        }

        // A link ends when the candidate is restored or the relationship is
        // cleared. Both sides are unlinked in the same batch.
        const wasRelated =
          previousRelationshipStatus === 'engaged' ||
          previousRelationshipStatus === 'married';
        // Clients may omit the id or send an empty id for an external
        // partner. Both forms must release the previous link and keep the name.
        const replacesWithExternal =
          updates.partnerOutsideApp === true &&
          !updates.partnerProfileId &&
          Boolean(String(updates.partnerName || '').trim());
        const clearsPartnerLink =
          !replacesWithExternal &&
          Object.prototype.hasOwnProperty.call(updates, 'partnerProfileId') &&
          !updates.partnerProfileId;
        if (replacesWithExternal) {
          profile.partnerProfileId = '';
        }
        // Checked when the relationship or the name is being written, so an
        // older card without a name stays editable.
        if (
          relationshipStatus !== previousRelationshipStatus ||
          'partnerName' in updates
        ) {
          assertPartnerNamed(profile);
        }

        const endsPartnerLink =
          Boolean(previousPartnerId) &&
          (clearsPartnerLink ||
            (wasArchived && profile.status === 'active') ||
            (wasRelated && !relationshipStatus));

        if (endsPartnerLink) {
          await unlinkPartner(profile, context, previousPartnerId);
          profile.partnerProfileId = '';
          profile.partnerName = '';
          profile.partnerOutsideApp = false;
          profile.collaborationMatchmaker = '';
        } else if (
          previousPartnerId &&
          String(profile.partnerProfileId || '') !== previousPartnerId
        ) {
          // The partner was replaced by another profile. The old partner must
          // not keep pointing at this profile.
          await unlinkPartner(profile, context, previousPartnerId);
        }

        // Ending a link must not drop the collaborator for someone who may not
        // choose one. Leaving the card is asked for explicitly.
        if (
          req.user.role === 'matchmaker' &&
          !mayAdminister &&
          updates.collaborationMatchmaker !== ''
        ) {
          profile.collaborationMatchmaker = storedCollaborator;
        }

        await syncPartnerRelationship(profile, relationshipStatus, context);
        const syncedMeetingPartner = hasMeetingUpdate
          ? await syncPartnerMeeting(profile, previousMeetingPartner, context)
          : null;

        // The edited profile, its partner, and the pair's match record are saved
        // together, or not at all.
        const currentPartnerId = String(profile.partnerProfileId || '');
        const partnerReplaced =
          Boolean(previousPartnerId) && previousPartnerId !== currentPartnerId;

        if (hasMeetingUpdate && !partnerReplaced) {
          // A change to the same partner's meeting must be an explicit
          // reschedule. This is checked before anything is written.
          applyMeetingChange({...previousMeeting}, profileMeetingRequest(profile), {
            actorId: req.user.id,
            reschedule,
          });
        }

        if (partnerReplaced && !hasMeetingUpdate) {
          // The meeting belonged to the partner that was replaced. It is
          // released on both profiles, so no stale link is left behind.
          if (wasBusy(previousMeeting)) {
            Object.assign(profile, meetingFieldsFor({status: 'available'}));
          }
          if (previousMeetingPartnerLinkedToMe) {
            Object.assign(previousMeetingPartner, meetingFieldsFor({status: 'available'}));
          }
        }

        const meetingStages = await buildMeetingPairStages({
          profile,
          user: req.user,
          reschedule,
          hasMeetingUpdate,
          partnerReplaced,
          previousPartnerId,
          partner: syncedMeetingPartner,
        });
        await writes.commit({stages: meetingStages});

        // Photos this update dropped are deleted only after the change is saved,
        // and only when no stored profile still uses them.
        if (removedRefs.length) {
          await deleteUnreferencedImages(removedRefs).catch(error => {
            console.warn('Failed to remove dropped profile images', redactForLog(error));
          });
        }

        const isMeetingScheduledNow =
          hasMeetingUpdate &&
          profile.meetingStatus === 'busy' &&
          getMeetingSnapshot(profile) !== previousMeetingSnapshot &&
          Boolean(getMeetingDateTime(profile));

        if (isMeetingScheduledNow) {
          const meetingPartner = await resolvePartnerProfile(profile, context);

          await sendMeetingScheduledNotification(
            profile,
            meetingPartner ? [profile, meetingPartner] : [profile],
            !partnerReplaced && isActiveMeeting(previousMeeting),
          );
        }

        let notificationResult = null;

        if (
          relationshipStatus !== previousRelationshipStatus ||
          String(profile.relationshipNotifiedStatus || '') !== relationshipStatus
        ) {
          notificationResult = await notifyRelationshipStatusOnce(
            profile,
            relationshipStatus,
          );
        }

        const [enrichedProfile] = await enrichProfilesWithMatcher(profile, req.user.role);

        res.json({
          profile: enrichedProfile,
          notification: notificationResult,
          syncedMeetingPartner: syncedMeetingPartner
            ? syncedMeetingPartner.id
            : null,
        });
      } catch (error) {
        next(error);
      } finally {
        await releaseCandidate?.();
      }
    },
  );
}

// For a caller who may not archive or restore. Engagement and marriage archive a
// card as part of the relationship, and stay allowed.
function assertNoArchiveChange(updates, stored) {
  const next = {
    relationshipStatus: stored.relationshipStatus,
    ...updates,
  };

  if (isSettled({relationshipStatus: next.relationshipStatus})) {
    return;
  }

  const wasArchived = stored.status === 'archived';
  const restores =
    wasArchived &&
    (updates.status === 'active' ||
      isSettled({relationshipStatus: stored.relationshipStatus}));
  const archives =
    (!wasArchived && updates.status === 'archived') ||
    (Boolean(updates.archivedReason) &&
      updates.archivedReason !== stored.archivedReason);

  if (restores || archives) {
    throw createAccessError(
      'Only the assigned matchmaker or an admin can archive or restore',
      'card_admin_forbidden',
      403,
    );
  }
}

// A meeting with a date and time, and no engagement in the same request.
function schedulesMeeting(updates) {
  return (
    updates.meetingStatus === 'busy' &&
    Boolean(updates.meetingDate) &&
    Boolean(updates.meetingTime) &&
    !isSettled(updates)
  );
}

function profileMeetingRequest(profile) {
  return {
    status: profile.meetingStatus,
    date: profile.meetingDate,
    time: profile.meetingTime,
    location: profile.meetingLocation,
  };
}

function wasBusy(meeting) {
  return String(meeting.meetingStatus || '') === 'busy';
}

// Each meeting write also updates the pair's single match record, in the same
// transaction as the profiles. A replaced partner's pair is released, so the old
// meeting is no longer associated with this candidate.
async function buildMeetingPairStages({
  profile,
  user,
  reschedule,
  hasMeetingUpdate,
  partnerReplaced,
  previousPartnerId,
  partner,
}) {
  const stages = [];
  const owner = profile.assignedMatchmaker || user.id;

  if (partnerReplaced && (await findPairMatchId(profile.id, previousPartnerId))) {
    stages.push(
      await pairStage({
        candidateId: profile.id,
        matchWithId: previousPartnerId,
        owner,
        actorId: user.id,
        requested: {status: 'available'},
        reschedule: false,
      }),
    );
  }

  if (hasMeetingUpdate && partner) {
    stages.push(
      await pairStage({
        candidateId: profile.id,
        matchWithId: partner.id,
        owner,
        actorId: user.id,
        requested: profileMeetingRequest(profile),
        reschedule,
      }),
    );
  }

  return stages;
}

// A stage for ProfileWriteSet.commit: the pair's existing record is found now,
// and it is read and written inside the commit transaction.
async function pairStage({candidateId, matchWithId, owner, actorId, requested, reschedule}) {
  const existingId = await findPairMatchId(candidateId, matchWithId);

  return async transaction => {
    const staged = await stagePairMatch(transaction, {
      candidateId,
      matchWithId,
      owner,
      existingId,
      mutate: record => applyMeetingChange(record, requested, {actorId, reschedule}),
    });
    return staged.apply;
  };
}

module.exports = updateRoute;
