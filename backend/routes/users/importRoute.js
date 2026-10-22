const multer = require('multer');
const User = require('../../models/User');
const {requireAuth} = require('../../middleware/auth');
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

        const workbook = xlsx.read(req.file.buffer, {type: 'buffer'});
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const rows = xlsx.utils.sheet_to_json(sheet, {defval: ''});

        let created = 0;
        let updated = 0;
        let skipped = 0;

        for (const row of rows) {
          const fullName = row.fullName || row.FullName || row.name || row.Name;
          const phone = normalizePhone(row.phone || row.Phone);
          const email = normalizeEmail(row.email || row.Email);
          const role = String(row.role || row.Role || 'matchmaker')
            .trim()
            .toLowerCase();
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
            item => normalizePhone(item.phone) === phone,
          );

          if (existing) {
            existing.fullName = String(fullName).trim();

            if (email) {
              existing.email = email;
            }

            existing.role = role;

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
