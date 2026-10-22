const {processMeetingReminders} = require('./processReminders');
const {startMeetingReminderScheduler} = require('./scheduler');

module.exports = {
  processMeetingReminders,
  startMeetingReminderScheduler,
};
