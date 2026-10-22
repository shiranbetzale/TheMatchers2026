function normalizeRelationshipStatus(status) {
  const normalizedStatus = String(status || '').trim().toLowerCase();

  if (
    normalizedStatus === 'married' ||
    normalizedStatus === 'marriedstatus' ||
    normalizedStatus === 'נשוי' ||
    normalizedStatus === 'נשואה' ||
    normalizedStatus === 'התחתנו'
  ) {
    return 'married';
  }

  return 'engaged';
}

module.exports = {normalizeRelationshipStatus};
