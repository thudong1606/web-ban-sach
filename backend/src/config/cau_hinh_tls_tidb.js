const fs = require('fs');

function getTidbSslOptions() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const enabled = process.env.DB_SSL === 'true' || (process.env.DB_SSL !== 'false' && host.endsWith('.tidbcloud.com'));
  if (!enabled) return undefined;

  const ssl = { minVersion: 'TLSv1.2' };
  if (process.env.DB_SSL_CA) ssl.ca = fs.readFileSync(process.env.DB_SSL_CA);
  return ssl;
}

module.exports = getTidbSslOptions;
