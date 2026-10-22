const express = require('express');

const listRoute = require('./listRoute');
const trackingRoute = require('./trackingRoute');
const createRoute = require('./createRoute');
const statusRoute = require('./statusRoute');
const shareLinkRoute = require('./shareLinkRoute');

const router = express.Router();

listRoute(router);
trackingRoute(router);
createRoute(router);
statusRoute(router);
shareLinkRoute(router);

module.exports = router;
