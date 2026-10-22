// Runs in the parent process before the workers start, so every test file sees
// UTC regardless of the developer machine's timezone.
module.exports = async () => {
  process.env.TZ = 'UTC';
};
