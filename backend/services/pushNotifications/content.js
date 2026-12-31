// Only the first word of each display name may reach the lock screen.
function firstWord(value) {
  if (typeof value !== 'string') return '';
  const word = value.trim().split(/\s+/, 1)[0];
  return /^\p{L}[\p{L}\p{M}'’׳־-]{0,39}$/u.test(word) ? word : '';
}

function firstName(profile) {
  const fullName = profile?.fullName;
  return firstWord(
    typeof fullName === 'string' && fullName.trim() ? fullName : profile?.name,
  );
}

function pairText(profile, partner) {
  const a = firstName(profile);
  const b = firstName(partner);
  return {
    he: a && b ? `${a} ו${b}` : 'בני הזוג',
    en: a && b ? `${a} and ${b}` : 'The couple',
  };
}

function relationshipContent(status, profile, partner) {
  const pair = pairText(profile, partner);
  const married = status === 'married';
  return {
    title: 'מזל טוב!',
    body: `${pair.he} ${married ? 'התחתנו' : 'התארסו'}!`,
    titleEn: 'Congratulations!',
    bodyEn: `${pair.en} ${married ? 'got married' : 'got engaged'}!`,
  };
}

const meetingTitles = {
  scheduled: ['נקבעה פגישה', 'Meeting scheduled'],
  rescheduled: ['מועד הפגישה השתנה', 'Meeting rescheduled'],
  reminder: ['תזכורת לפגישה', 'Meeting reminder'],
  cancelled: ['הפגישה בוטלה', 'Meeting cancelled'],
};

function meetingContent(kind, profile, partner) {
  const pair = pairText(profile, partner);
  const [title, titleEn] = meetingTitles[kind];
  const details = [];
  if (kind === 'scheduled' || kind === 'rescheduled') {
    const date = new Date(profile.meetingDate || '');
    if (Number.isFinite(date.getTime())) {
      details.push(
        new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Jerusalem',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }).format(date),
      );
    }
  }
  const time =
    typeof profile.meetingTime === 'string' ? profile.meetingTime.trim() : '';
  if (kind !== 'cancelled' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    details.push(time);
  }
  return {
    title,
    titleEn,
    body: [pair.he, ...details].join(' · '),
    bodyEn: [pair.en, ...details].join(' · '),
  };
}

module.exports = {relationshipContent, meetingContent};
