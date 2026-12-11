const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured in the production environment.');
}

module.exports = process.env.JWT_SECRET || 'dev-secret';
