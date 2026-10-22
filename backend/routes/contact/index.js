const express = require('express');

const statusRoute = require('./statusRoute');
const requestsRoutes = require('./requestsRoutes');
const createRoute = require('./createRoute');

const router = express.Router();

statusRoute(router);
requestsRoutes(router);
createRoute(router);

module.exports = router;
