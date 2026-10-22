const {REMINDER_CHECK_INTERVAL_MS} = require('./constants');
const {processMeetingReminders} = require('./processReminders');

let reminderInterval;

function startMeetingReminderScheduler() {
  if (reminderInterval) {
    return;
  }

  processMeetingReminders();
  reminderInterval = setInterval(
    processMeetingReminders,
    REMINDER_CHECK_INTERVAL_MS,
  );
}

module.exports = {startMeetingReminderScheduler};
