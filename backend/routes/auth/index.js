const express = require('express');

const registerRoutes = require('./registerRoutes');
const loginRoutes = require('./loginRoutes');
const candidateRoutes = require('./candidateRoutes');

const router = express.Router();

registerRoutes(router);
loginRoutes(router);
candidateRoutes(router);

module.exports = router;
