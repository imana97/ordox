const { randomBytes } = require('node:crypto');
const path = require('node:path');
const Parse = require('parse/node');

require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

async function bootstrap() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: npm run bootstrap:local -- owner@example.test');
  }
  const port = process.env.PORT || 3001;
  const parseUrl = new URL(process.env.PARSE_SERVER_URL || `http://127.0.0.1:${port}/parse`);
  if (!['http:', 'https:'].includes(parseUrl.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(parseUrl.hostname) ||
      parseUrl.username || parseUrl.password) {
    throw new Error('Bootstrap requires a loopback PARSE_SERVER_URL');
  }
  const masterKey = process.env.PARSE_MASTER_KEY;
  if (!masterKey || masterKey.length < 32) {
    throw new Error('Set PARSE_MASTER_KEY to the builder’s configured secret');
  }

  Parse.initialize(process.env.PARSE_APP_ID || 'ordox', process.env.PARSE_JAVASCRIPT_KEY || 'javascript-key', masterKey);
  Parse.serverURL = parseUrl.href.replace(/\/$/, '');

  const verify = { useMasterKey: true };
  const query = new Parse.Query(Parse.User).equalTo('email', email);
  let owner = await query.first(verify);
  if (!owner) {
    if (process.env.SMTP_HOST) {
      throw new Error('Sign up and verify the account first when SMTP is enabled');
    }
    const password = randomBytes(24).toString('base64url');
    owner = new Parse.User({ username: email, email, password });
    owner.set('emailVerified', true);
    await owner.save(null, verify);
    console.log(`Local login: ${email}`);
    console.log(`Generated password: ${password}`);
  } else if (!owner.get('emailVerified')) {
    throw new Error('Address belongs to an existing unverified account. Choose a new address or verify the existing account.');
  }

  const code = randomBytes(8).toString('hex').toUpperCase().match(/.{4}/g).join('-');
  await new Parse.Object('Coupon', { code, issuedTo: owner.toPointer(), ACL: new Parse.ACL() }).save(null, verify);
  console.log(`App creation coupon: ${code}`);
}

bootstrap().catch(error => {
  console.error(`Bootstrap failed: ${error.message}`);
  process.exitCode = 1;
});
