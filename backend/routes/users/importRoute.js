const multer = require('multer');
const User = require('../../models/User');
const {requireAuth} = require('../../middleware/auth');
const {normalizeLocalPhone} = require('../auth/phone');
const {
  allowedRoles,
  normalizePhone,
  normalizeEmail,
  normalizeGender,
  createHttpError,
} = require('./helpers');

let xlsx;

try {
  xlsx = require('xlsx');
} catch (err) {
  xlsx = null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {fileSize: 5 * 1024 * 1024},
});

// A spreadsheet that treats a phone as a number drops its leading zero. No
// Israeli number is 9 digits starting with 5 or 7, or 8 digits starting with an
// area code, so the zero can be put back safely.
function importPhone(value) {
  const digits = normalizePhone(value);

  return /^(?:[57]\d{8}|[23489]\d{7})$/.test(digits) ? `0${digits}` : digits;
}

function importRoute(router) {
  router.post(
    '/import',
    requireAuth(['admin']),
    upload.single('file'),
    async (req, res, next) => {
      try {
        if (!xlsx) {
          throw createHttpError('xlsx module not installed', 500);
        }

        if (!req.file) {
          throw createHttpError('file is required', 400);
        }

        // raw: CSV values stay as written, so "050..." keeps its zero.
        const workbook = xlsx.read(req.file.buffer, {type: 'buffer', raw: true});
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const rows = xlsx.utils.sheet_to_json(sheet, {defval: ''});

        let created = 0;
        let updated = 0;
        let skipped = 0;

        for (const row of rows) {
          const fullName = row.fullName || row.FullName || row.name || row.Name;
          const phone = importPhone(row.phone || row.Phone);
          const email = normalizeEmail(row.email || row.Email);
          // Empty when the file says nothing about the role.
          const requestedRole = String(row.role || row.Role || '')
            .trim()
            .toLowerCase();
          const role = requestedRole || 'matchmaker';
          const gender = normalizeGender(row.gender || row.Gender);

          if (!fullName || !phone) {
            skipped += 1;
            continue;
          }

          if (!allowedRoles.includes(role)) {
            skipped += 1;
            continue;
          }

          const existingUsers = await User.find({});
          const existing = existingUsers.find(
            item => normalizeLocalPhone(item.phone) === normalizeLocalPhone(phone),
          );

          if (existing) {
            existing.fullName = String(fullName).trim();

            if (email) {
              existing.email = email;
            }

            // An existing account keeps its role unless the file names one.
            if (requestedRole) {
              existing.role = requestedRole;
            }

            if (gender) {
              existing.gender = gender;
            }

            await existing.save();
            updated += 1;
          } else {
            const user = new User({
              fullName: String(fullName).trim(),
              phone,
              email,
              role,
              gender,
              isActive: true,
            });

            await user.save();
            created += 1;
          }
        }

        res.json({
          summary: {
            created,
            updated,
            skipped,
            total: rows.length,
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );
}

module.exports = importRoute;
