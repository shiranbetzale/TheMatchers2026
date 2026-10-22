const {normalizePhone, normalizeLocalPhone} = require('./phone');

function getStoreReviewConfig() {
  return {
    matchmakerPhone: normalizePhone(
      process.env.STORE_REVIEW_PHONE || '0500000099',
    ),
    candidatePhone: normalizeLocalPhone(
      process.env.STORE_REVIEW_CANDIDATE_PHONE ||
        process.env.STORE_REVIEW_PHONE ||
        '0500000099',
    ),
    candidateCode: normalizePhone(
      process.env.STORE_REVIEW_CANDIDATE_CODE ||
        process.env.STORE_REVIEW_PASSWORD ||
        '123456',
    ),
  };
}

function isStoreReviewCandidateLogin({phone, matchmakerPhone, code}) {
  const review = getStoreReviewConfig();

  return (
    phone === review.candidatePhone &&
    matchmakerPhone === review.matchmakerPhone &&
    code === review.candidateCode
  );
}

module.exports = {
  getStoreReviewConfig,
  isStoreReviewCandidateLogin,
};
