const {
  getUserTokens,
  getMatchmakerTokens,
  getAdminTokens,
  getAllUserTokens,
} = require('./tokens');
const {sendPushNotification} = require('./send');
const {
  notifyProfileCreated,
  notifyContactRequestCreated,
  notifyProfileRelationshipStatus,
  notifyRelationshipStatus,
  notifyMeetingReminder,
} = require('./notifications');

module.exports = {
  getUserTokens,
  getMatchmakerTokens,
  getAdminTokens,
  getAllUserTokens,
  notifyContactRequestCreated,
  notifyProfileCreated,
  notifyProfileRelationshipStatus,
  notifyMeetingReminder,
  notifyRelationshipStatus,
  sendPushNotification,
};
