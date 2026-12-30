export interface ClerkServerConfig {
  publishableKey: string;
  secretKey: string;
  enabled: boolean;
}

/**
 * Single source of truth for server-side Clerk configuration.
 * Secret keys are read strictly from process.env and never exposed to the client.
 */
export function getClerkServerConfig(): ClerkServerConfig {
  const publishableKey = (
    process.env.CLERK_PUBLISHABLE_KEY ||
    process.env.VITE_CLERK_PUBLISHABLE_KEY ||
    ''
  ).trim();
  const secretKey = (process.env.CLERK_SECRET_KEY || '').trim();
  const enabled = Boolean(
    /^pk_(test|live)_/.test(publishableKey) && /^sk_(test|live)_/.test(secretKey)
  );
  return { publishableKey, secretKey, enabled };
}
