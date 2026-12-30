const {
  getUserTokens,
  getMatchmakerTokens,
  getAdminTokens,
  getProfileStaffTokens,
} = require('./tokens');
const {sendPushNotification} = require('./send');
const {
  notifyProfileCreated,
  notifyContactRequestCreated,
  notifyProfileRelationshipStatus,
  notifyRelationshipStatus,
  notifyMeetingReminder,
  notifyMeetingScheduled,
} = require('./notifications');

module.exports = {
  getUserTokens,
  getMatchmakerTokens,
  getAdminTokens,
  getProfileStaffTokens,
  notifyContactRequestCreated,
  notifyProfileCreated,
  notifyProfileRelationshipStatus,
  notifyMeetingReminder,
  notifyMeetingScheduled,
  notifyRelationshipStatus,
  sendPushNotification,
};
