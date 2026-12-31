const Match = require('../../models/Match');
const {
  applyMeetingChange,
  isActiveMeeting,
  findPairMatchId,
  savePairMatch,
} = require('../../services/meetingPairs');
const {requireAuth} = require('../../middleware/auth');
const {loadProfiles, ensureAccess, serializeMatch} = require('./helpers');
const {isSettled} = require('../profiles/helpers');
const {
  getMeetingDateTime,
  getMeetingSnapshot,
} = require('../../services/meetingReminders/meetingTime');
const {sendMeetingScheduledNotification} = require('../../services/meetingReminders');

function trackingRoute(router) {
  router.put(
    '/tracking',
    requireAuth(['admin', 'matchmaker']),
    async (req, res, next) => {
      try {
        const {candidateId, matchWithId} = req.body;

        if (!candidateId || !matchWithId || candidateId === matchWithId) {
          const error = new Error(
            'Distinct candidateId and matchWithId are required',
          );
          error.status = 400;
          throw error;
        }

        const {candidate, matchWith} = await loadProfiles(
          candidateId,
          matchWithId,
        );

        if (!candidate || !matchWith) {
          const error = new Error('Profiles not found');
          error.status = 404;
          throw error;
        }

        if (req.user.role !== 'admin' && !ensureAccess(req.user, candidate)) {
          const error = new Error('Not allowed to track this match');
          error.status = 403;
          throw error;
        }

        const hasMeetingUpdate = Object.prototype.hasOwnProperty.call(
          req.body,
          'meetingStatus',
        );

        if (
          req.body.meetingStatus === 'busy' &&
          (isSettled(candidate) || isSettled(matchWith))
        ) {
          const error = new Error('An engaged or archived candidate cannot be scheduled');
          error.status = 409;
          error.code = 'candidate_unavailable';
          throw error;
        }

        // The pair's one match record is read and written in one transaction,
        // shared with profile meeting saves, so it is never duplicated.
        const existingId = await findPairMatchId(candidate.id, matchWith.id);
        const {id, previous} = await savePairMatch({
          candidateId: candidate.id,
          matchWithId: matchWith.id,
          owner: candidate.assignedMatchmaker || req.user.id,
          existingId,
          mutate: record => {
            if (req.body.offered === true) {
              record.offered = true;
              record.offeredAt = new Date();
            }

            if (hasMeetingUpdate) {
              applyMeetingChange(
                record,
                {
                  status: req.body.meetingStatus,
                  date: req.body.meetingDate,
                  time: req.body.meetingTime,
                  location: req.body.meetingLocation,
                },
                {actorId: req.user.id, reschedule: req.body.reschedule === true},
              );
            }

            return record;
          },
        });

        const match = await Match.findById(id);
        const previousMeetingSnapshot = getMeetingSnapshot(previous || {});

        const isMeetingScheduledNow =
          hasMeetingUpdate &&
          match.meetingStatus === 'busy' &&
          getMeetingSnapshot(match) !== previousMeetingSnapshot &&
          Boolean(getMeetingDateTime(match));

        if (isMeetingScheduledNow) {
          await sendMeetingScheduledNotification(
            {
              id: candidate.id,
              fullName: candidate.fullName,
              name: candidate.name,
              meetingStatus: match.meetingStatus,
              meetingDate: match.meetingDate,
              meetingTime: match.meetingTime,
              meetingLocation: match.meetingLocation,
            },
            [candidate, matchWith],
            isActiveMeeting(previous),
          );
        }

        res.json({match: serializeMatch(match)});
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = trackingRoute;
