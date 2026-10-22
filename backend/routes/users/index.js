const express = require('express');

const registerRoutes = require('./registerRoutes');
const listRoutes = require('./listRoutes');
const updateRoute = require('./updateRoute');
const deleteRoute = require('./deleteRoute');
const importRoute = require('./importRoute');

const router = express.Router();

registerRoutes(router);
listRoutes(router);
updateRoute(router);
deleteRoute(router);
importRoute(router);

module.exports = router;
