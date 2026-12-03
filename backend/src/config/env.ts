import dotenv from 'dotenv';

dotenv.config();

const DEV_JWT_FALLBACK = 'secret';
const DEV_JWT_REFRESH_FALLBACK = 'refreshsecret';

const INSECURE_PLACEHOLDER_SECRETS = new Set([
  'secret',
  'refreshsecret',
  'your_super_secret_jwt_key_change_this_in_production',
  'your_super_secret_refresh_key_change_this_in_production',
  'your_strong_random_secret_32chars',
  'another_strong_random_secret',
  'changeme',
  'change_me',
  'replace_me',
]);

const DOCKER_DEFAULT_SECRETS = new Set([
  'supersecretjwtkeychangeinprod',
  'supersecretrefreshkeychangeinprod',
]);

export interface ValidatedEnv {
  nodeEnv: string;
  isProduction: boolean;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  clientUrl: string;
}

export class EnvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvValidationError';
  }
}

export const isProductionEnv = (): boolean => process.env.NODE_ENV === 'production';

function readSecret(
  key: 'JWT_SECRET' | 'JWT_REFRESH_SECRET',
  devFallback: string
): string {
  const raw = process.env[key]?.trim();

  if (!isProductionEnv()) {
    return raw || devFallback;
  }

  if (!raw) {
    throw new EnvValidationError(`${key} must be set in production.`);
  }

  if (INSECURE_PLACEHOLDER_SECRETS.has(raw.toLowerCase())) {
    throw new EnvValidationError(
      `${key} is using an insecure placeholder value in production.`
    );
  }

  return raw;
}

/**
 * Returns the JWT signing/verification secret, enforcing production presence.
 */
export const getJwtSecret = (): string => readSecret('JWT_SECRET', DEV_JWT_FALLBACK);

/**
 * Returns the JWT refresh signing/verification secret, enforcing production presence.
 */
export const getJwtRefreshSecret = (): string =>
  readSecret('JWT_REFRESH_SECRET', DEV_JWT_REFRESH_FALLBACK);

/**
 * Validates required environment variables before any service or socket initializes.
 */
export function validateEnv(): ValidatedEnv {
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const isProd = nodeEnv === 'production';
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate PORT if provided
  const rawPort = process.env.PORT?.trim();
  const port = rawPort ? Number(rawPort) : 5000;
  if (rawPort && (!Number.isInteger(port) || port < 1 || port > 65535)) {
    errors.push(`PORT ("${rawPort}") must be an integer between 1 and 65535.`);
  }

  // Validate DATABASE_URL
  const databaseUrl = process.env.DATABASE_URL?.trim() || '';
  if (!databaseUrl) {
    errors.push(
      'DATABASE_URL is missing. Set a PostgreSQL connection string (or link gfit-db on Render).'
    );
  } else if (
    !databaseUrl.startsWith('postgresql://') &&
    !databaseUrl.startsWith('postgres://') &&
    !databaseUrl.startsWith('prisma://')
  ) {
    errors.push(
      'DATABASE_URL must start with postgresql://, postgres://, or prisma://.'
    );
  }

  // Validate JWT secrets
  const secretEntries: Array<{
    key: 'JWT_SECRET' | 'JWT_REFRESH_SECRET';
    value: string;
    hint: string;
  }> = [
    {
      key: 'JWT_SECRET',
      value: process.env.JWT_SECRET?.trim() || '',
      hint: 'Generate a strong secret (e.g. `openssl rand -hex 32`) or use render.yaml `generateValue: true`.',
    },
    {
      key: 'JWT_REFRESH_SECRET',
      value: process.env.JWT_REFRESH_SECRET?.trim() || '',
      hint: 'Generate a separate strong secret (e.g. `openssl rand -hex 32`) or use render.yaml `generateValue: true`.',
    },
  ];

  const [rawJwtSecret, rawJwtRefreshSecret] = secretEntries.map((s) => s.value);

  if (isProd) {
    for (const { key, value, hint } of secretEntries) {
      if (!value) {
        errors.push(`${key} is missing. ${hint}`);
      } else if (INSECURE_PLACEHOLDER_SECRETS.has(value.toLowerCase())) {
        errors.push(
          `${key} is still set to an example/placeholder value. Replace it with a strong random secret.`
        );
      } else if (DOCKER_DEFAULT_SECRETS.has(value.toLowerCase()) || value.length < 32) {
        warnings.push(
          `${key} is weak or shorter than 32 characters; rotate it to a strong random value in production.`
        );
      }
    }

    if (rawJwtSecret && rawJwtRefreshSecret && rawJwtSecret === rawJwtRefreshSecret) {
      warnings.push(
        'JWT_SECRET and JWT_REFRESH_SECRET are identical; use two distinct random secrets.'
      );
    }

    if (!process.env.CLIENT_URL?.trim()) {
      warnings.push(
        'CLIENT_URL is not set in production; CORS and auth cookie settings will default to http://localhost:3000.'
      );
    }
  }

  if (errors.length > 0) {
    const details = errors.map((err) => `  • ${err}`).join('\n');
    const hint = isProd
      ? '\n\nHow to fix on Render:\n' +
        '  1. Deploy using the root render.yaml Blueprint (auto-generates JWT_SECRET & JWT_REFRESH_SECRET), OR\n' +
        '  2. Open Render Dashboard -> Your Service -> Environment, add the missing variables, and redeploy.'
      : '';
    throw new EnvValidationError(
      `Invalid environment configuration (NODE_ENV=${nodeEnv}):\n${details}${hint}`
    );
  }

  for (const warning of warnings) {
    console.warn(`⚠️ [Env Warning]: ${warning}`);
  }

  return {
    nodeEnv,
    isProduction: isProd,
    port,
    databaseUrl,
    jwtSecret: rawJwtSecret || DEV_JWT_FALLBACK,
    jwtRefreshSecret: rawJwtRefreshSecret || DEV_JWT_REFRESH_FALLBACK,
    clientUrl: process.env.CLIENT_URL?.trim() || 'http://localhost:3000',
  };
}

/**
 * Validates environment configuration and exits cleanly with status 1 on failure.
 */
export function validateEnvOrExit(): ValidatedEnv {
  try {
    return validateEnv();
  } catch (err: any) {
    console.error(`❌ [Cluster Startup Error]: ${err?.message || err}`);
    process.exit(1);
  }
}
