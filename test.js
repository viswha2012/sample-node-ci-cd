// super-simple "unit test" verifying express file loads
try {
  const app = require('./index.js'); // won't return anything, but require should not throw
  console.log('TEST: require succeeded');
  process.exit(0);
} catch (err) {
  console.error('TEST FAILED', err);
  process.exit(1);
}
