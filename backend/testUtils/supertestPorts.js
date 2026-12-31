// supertest listens on a random port of `::` and calls 127.0.0.1. The OS may
// hand out a port that another program (emulator, adb, editor) already holds on
// 127.0.0.1, and that program then answers the request. So the port is chosen
// here, below the OS's random range, with a separate block for each Jest worker.
const Test = require('supertest/lib/test');

const BLOCK_SIZE = 500;
const firstPort = 20000 + Number(process.env.JEST_WORKER_ID || 1) * BLOCK_SIZE;
let requestCount = 0;

Test.prototype.serverAddress = function serverAddress(app, path) {
  if (!app.address()) {
    this._server = app.listen(firstPort + (requestCount++ % BLOCK_SIZE));
  }
  return `http://127.0.0.1:${app.address().port}${path}`;
};
