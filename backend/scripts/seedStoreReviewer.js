const path = require('path');
require('dotenv').config({path: path.join(__dirname, '..', '.env')});
const {connectToDatabase} = require('../config/db');
const User = require('../models/User');

const normalizePhone = value => String(value || '').replace(/\D/g, '');

const reviewer = {
  fullName: process.env.STORE_REVIEW_FULL_NAME || 'Store Review User',
  phone: normalizePhone(process.env.STORE_REVIEW_PHONE || '0500000099'),
  email: (
    process.env.STORE_REVIEW_EMAIL || 'store-review@thematchers.app'
  ).toLowerCase(),
  password: process.env.STORE_REVIEW_PASSWORD || '123456',
  role: process.env.STORE_REVIEW_ROLE || 'admin',
};

async function seedStoreReviewer() {
  if (!reviewer.fullName || !reviewer.phone || !reviewer.email || !reviewer.password) {
    throw new Error(
      'STORE_REVIEW_FULL_NAME, STORE_REVIEW_PHONE, STORE_REVIEW_EMAIL and STORE_REVIEW_PASSWORD are required',
    );
  }

  if (!['admin', 'matchmaker'].includes(reviewer.role)) {
    throw new Error('STORE_REVIEW_ROLE must be admin or matchmaker');
  }

  await connectToDatabase();

  const user = await User.findOne({
    $or: [{phone: reviewer.phone}, {email: reviewer.email}],
  }).select('+passwordHash');

  const reviewUser =
    user ||
    new User({
      fullName: reviewer.fullName,
      phone: reviewer.phone,
      email: reviewer.email,
    });

  reviewUser.fullName = reviewer.fullName;
  reviewUser.phone = reviewer.phone;
  reviewUser.email = reviewer.email;
  reviewUser.role = reviewer.role;
  reviewUser.isActive = true;
  reviewUser.setPassword(reviewer.password);

  await reviewUser.save();

  console.log(`Store review user is ready: ${reviewer.phone}`);
}

seedStoreReviewer().catch(error => {
  console.error('Failed to seed store review user', error);
  process.exitCode = 1;
});
