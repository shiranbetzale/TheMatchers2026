const express = require('express');
const {requireAuth} = require('../middleware/auth');
const {listLogs} = require('../services/logStore');

const router = express.Router();

router.get('/', requireAuth(['admin']), async (_req, res, next) => {
  try {
    res.json({logs: await listLogs()});
  } catch (error) {
    next(error);
  }
});

module.exports = router;
