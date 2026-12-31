// Passes requests through. Netlify answers 429 itself once an address goes over the limit.
// The limit leaves room for many members signing in on the church's shared Wi-Fi.
export default async () => undefined;

export const config = {
  path: ['/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password'],
  method: 'POST',
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};
