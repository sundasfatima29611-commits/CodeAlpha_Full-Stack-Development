const crypto = require('crypto');

// JazzCash Hosted Checkout Page secure-hash algorithm: sort all pp_* fields
// alphabetically by key, join their values with '&', prepend the integrity
// salt, then HMAC-SHA256 the whole string using the integrity salt as key.
// Uppercase hex output, per JazzCash's documented spec.
function jazzCashSecureHash(fields, integritySalt) {
  const sortedKeys = Object.keys(fields).sort();
  const joined = sortedKeys.map((key) => fields[key]).join('&');
  const hmac = crypto.createHmac('sha256', integritySalt);
  hmac.update(`${integritySalt}&${joined}`);
  return hmac.digest('hex').toUpperCase();
}

// Easypaisa Hosted Checkout hashed-request: HMAC-SHA256 over the sorted
// "key=value" pairs joined with '&', using the store hash key, base64-encoded.
function easypaisaHashedRequest(fields, hashKey) {
  const sortedKeys = Object.keys(fields).sort();
  const joined = sortedKeys.map((key) => `${key}=${fields[key]}`).join('&');
  const hmac = crypto.createHmac('sha256', hashKey);
  hmac.update(joined);
  return hmac.digest('base64');
}

module.exports = { jazzCashSecureHash, easypaisaHashedRequest };
