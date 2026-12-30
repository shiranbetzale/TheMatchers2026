const Match = require('../../models/Match');
const {requireAuth} = require('../../middleware/auth');
const {loadProfiles, ensureAccess, hasCompletedMeeting, serializeMatch} = require('./helpers');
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

        let match = await Match.findOne({
          candidate: candidate.id,
          matchWith: matchWith.id,
        });

        if (!match) {
          match = new Match({
            candidate: candidate.id,
            matchWith: matchWith.id,
            owner: candidate.assignedMatchmaker || req.user.id,
          });
        }

        if (req.body.offered === true) {
          match.offered = true;
          match.offeredAt = new Date();
        }

        const hasMeetingUpdate = Object.prototype.hasOwnProperty.call(
          req.body,
          'meetingStatus',
        );
        const previousMeetingSnapshot = getMeetingSnapshot(match);

        if (hasMeetingUpdate) {
          const isBusy = req.body.meetingStatus === 'busy';
          match.meetingStatus = isBusy ? 'busy' : 'available';
          match.meetingDate = isBusy ? req.body.meetingDate || '' : '';
          match.meetingTime = isBusy ? req.body.meetingTime || '' : '';
          match.meetingLocation = isBusy ? req.body.meetingLocation || '' : '';
          match.met = hasCompletedMeeting(match);
        }

        await match.save();

        const isMeetingScheduledNow =
          hasMeetingUpdate &&
          match.meetingStatus === 'busy' &&
          getMeetingSnapshot(match) !== previousMeetingSnapshot &&
          Boolean(getMeetingDateTime(match));

        if (isMeetingScheduledNow) {
          // Participants are the two profiles; the view names the other one.
          await sendMeetingScheduledNotification(
            {
              id: candidate.id,
              fullName: candidate.fullName,
              partnerName: matchWith.fullName,
              meetingStatus: match.meetingStatus,
              meetingDate: match.meetingDate,
              meetingTime: match.meetingTime,
              meetingLocation: match.meetingLocation,
            },
            [candidate, matchWith],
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
