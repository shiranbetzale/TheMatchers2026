const express = require('express');

const listRoute = require('./listRoute');
const createRoute = require('./createRoute');
const duplicateCheckRoute = require('./duplicateCheckRoute');
const detailRoute = require('./detailRoute');
const updateRoute = require('./updateRoute');
const archiveRoute = require('./archiveRoute');
const unarchiveRoute = require('./unarchiveRoute');
const deleteRoute = require('./deleteRoute');
const ownerRoute = require('./ownerRoute');

const router = express.Router();

listRoute(router);
createRoute(router);
duplicateCheckRoute(router);
detailRoute(router);
updateRoute(router);
archiveRoute(router);
unarchiveRoute(router);
deleteRoute(router);
ownerRoute(router);

module.exports = router;
