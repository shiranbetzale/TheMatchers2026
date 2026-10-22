const User = require('../../models/User');
const {normalizePhone, normalizeLocalPhone, buildPhoneLookupValues} = require('./phone');

function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase();
}

async function findAllUsers() {
  return User.find({});
}

async function findUserByPhoneFast(phone) {
  const phoneValues = buildPhoneLookupValues(phone);

  if (!phoneValues.length) {
    return null;
  }

  const snapshot = await User.collection
    .where('phone', 'in', phoneValues.slice(0, 30))
    .get();

  const users = snapshot.docs.map(doc => User._fromSnapshot(doc)).filter(Boolean);
  const normalizedPhone = normalizeLocalPhone(phone);

  return (
    users.find(user => normalizeLocalPhone(user.phone) === normalizedPhone) ||
    users[0] ||
    null
  );
}

async function findUserByPhone(phone) {
  const fastMatch = await findUserByPhoneFast(phone);

  if (fastMatch) {
    return fastMatch;
  }

  const normalizedPhone = normalizeLocalPhone(phone);
  const users = await findAllUsers();

  return (
    users.find(
      user => normalizeLocalPhone(user.phone) === normalizedPhone,
    ) || null
  );
}

async function findUserByPhoneOrEmail(phone, email) {
  const normalizedEmail = normalizeEmail(email);
  const [userByPhone, emailSnapshot] = await Promise.all([
    findUserByPhoneFast(phone),
    normalizedEmail
      ? User.collection.where('email', '==', normalizedEmail).get()
      : Promise.resolve({docs: []}),
  ]);
  const userByEmail =
    emailSnapshot.docs.map(doc => User._fromSnapshot(doc)).filter(Boolean)[0] ||
    null;

  if (userByPhone || userByEmail) {
    return userByPhone || userByEmail;
  }

  return null;
}

module.exports = {
  normalizeEmail,
  findAllUsers,
  findUserByPhoneFast,
  findUserByPhone,
  findUserByPhoneOrEmail,
};
