// Field allowlist for profile writes. A request body is reduced to these keys
// before it reaches the model, so a client can never choose the document id,
// the owner, or server-managed bookkeeping (see PROTECTED_FIELDS).

const FORM_FIELDS = [
  'BigYeshiva', 'age', 'beardType', 'birthDate', 'birthDateHe', 'bodyStructure',
  'childCustody', 'city', 'clothes', 'colel', 'countOfChildren', 'education',
  'familyInfo', 'fatherName', 'firstName', 'fullName', 'gender', 'hasChildCustody',
  'hasDivorcedParents', 'hashkafa', 'hasidut', 'helpWithMoney',
  'helpWithMoneyDetails', 'highSchoolName', 'hight', 'hobbies',
  'hozerBitshoveAge', 'importantInfo', 'isCohen', 'isGer', 'isHasDrivingLicense',
  'isNationalService', 'isOrphan', 'isServedInArmy', 'isSmoker',
  'isStayInCurrentLocation', 'isVaccinatedCorona', 'kibutz', 'lastName', 'mail',
  'matchArea', 'matchBeardType', 'matchBodyStructure', 'matchClothes',
  'matchCountOfChildren', 'matchEducation', 'matchHashkafa', 'matchHasidut',
  'matchImportantInfo', 'matchIsDrivingLicense', 'matchIsGer',
  'matchIsHozerBitshuva', 'matchIsVaccinatedCorona', 'matchIsWantArmy',
  'matchIsWantCohen', 'matchIsWantDivorcedParents', 'matchIsWantNationalService',
  'matchIsWantOrphan', 'matchIsWantSmoker', 'matchRangeAges', 'matchRangeHeights',
  'matchSkinColor', 'matchStatus', 'matchTribe', 'matchTypeOfPhone',
  'matchWhatWorks', 'matchZerem', 'motherName', 'nameOfWork', 'phone',
  'phonesForInquiries', 'rabbiName', 'rabbiPhone', 'seminarName', 'skinColor',
  'smallYeshiva', 'status', 'tribe', 'typeOfHeadCover', 'typeOfPhone',
  'whatLearning', 'whatWorks', 'zerem',
];

// Fields the client may write on create and on update.
const PROFILE_WRITABLE_FIELDS = [
  ...FORM_FIELDS,
  'name',
  'maritalStatus',
  'images',
  'mainImageIndex',
  'relationshipStatus',
  'partnerName',
  'partnerProfileId',
  'partnerOutsideApp',
  'archivedReason',
  'assignedMatchmaker',
  'collaborationMatchmaker',
  'matcherName',
  'matcherPhone',
  'matcherMail',
  'meetingStatus',
  'meetingDate',
  'meetingTime',
  'meetingLocation',
];

// Never accepted from a client. They are either the document id, ownership,
// or bookkeeping the server maintains (notification and reminder state).
const PROTECTED_FIELDS = [
  '_id',
  'id',
  'ownerUserId',
  'createdAt',
  'updatedAt',
  'constructorModel',
  'passwordHash',
  'relationshipNotifiedStatus',
  'relationshipNotifiedAt',
  'candidatePermissionConfirmedAt',
  'meetingReminderDayFor',
  'meetingReminderDaySentAt',
  'meetingReminderHourFor',
  'meetingReminderHourSentAt',
];

const WRITABLE_SET = new Set(PROFILE_WRITABLE_FIELDS);

function pickProfileFields(body) {
  const picked = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return picked;
  }

  for (const key of Object.keys(body)) {
    if (WRITABLE_SET.has(key) && body[key] !== undefined) {
      picked[key] = body[key];
    }
  }

  return picked;
}

module.exports = {
  PROFILE_WRITABLE_FIELDS,
  PROTECTED_FIELDS,
  pickProfileFields,
};
