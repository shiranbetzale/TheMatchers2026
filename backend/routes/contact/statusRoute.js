function statusRoute(router) {
  router.get('/status', (_req, res) => {
    res.json({
      ok: true,
      contact: {
        storage: 'firestore',
        collection: 'contactRequests',
        deliveryMode: 'in_app_requests',
        isConfigured: true,
      },
    });
  });
}

module.exports = statusRoute;
